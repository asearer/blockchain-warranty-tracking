"""
Enhanced Receipt Extraction System for Warranty Tracking
Supports OCR, NLP-based parsing, and data extraction from purchase receipts.

This module provides functionality to:
- Extract text from receipt images using OCR
- Parse extracted text to identify key warranty information
- Extract dates, amounts, product names, retailer info
- Validate and structure the extracted data
- Support multiple receipt formats and languages

Requirements:
- pytesseract (OCR engine)
- Pillow (image processing)
- spacy (NLP processing)
- dateutil (date parsing)
- regex (pattern matching)
"""

import os
import re
import json
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any

try:
    # NOTE: The following imports require Pillow, pytesseract, dateutil, and spacy to be installed in your environment.
    from PIL import Image, ImageEnhance, ImageFilter
    import pytesseract
    from dateutil import parser as date_parser
    import spacy
except ImportError as e:
    print(f"Missing required dependencies: {e}")
    print("Install with: pip install pillow pytesseract python-dateutil spacy")
    print("Also download spaCy model: python -m spacy download en_core_web_sm")
    # If running in an environment without these, tests and OCR will not work.
    import sys
    sys.exit(1)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('receipt_extractor.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

class ReceiptExtractor:
    """Enhanced receipt extraction and parsing system."""

    def __init__(self, tesseract_path: Optional[str] = None, spacy_model: str = "en_core_web_sm"):
        """
        Initialize the receipt extractor.

        Args:
            tesseract_path: Path to tesseract executable
            spacy_model: SpaCy model to use for NLP
        """
        self.tesseract_path = tesseract_path
        self.spacy_model = spacy_model

        # Configure tesseract path if provided
        if tesseract_path:
            pytesseract.pytesseract.tesseract_cmd = tesseract_path

        # Load spaCy model
        try:
            self.nlp = spacy.load(spacy_model)
        except OSError:
            logger.warning(f"SpaCy model '{spacy_model}' not found. Install with: python -m spacy download {spacy_model}")
            self.nlp = None

        # Common retailer patterns
        self.retailer_patterns = [
            r'walmart',
            r'target',
            r'best\s*buy',
            r'amazon',
            r'apple\s*store?',
            r'home\s*depot',
            r'costco',
            r'sam\'?s\s*club',
            r'staples',
            r'office\s*depot',
            r'micro\s*center',
            r'newegg',
            r'b&h',
            r'adorama',
        ]

        # Product category patterns
        self.product_categories = {
            'electronics': [
                r'laptop', r'computer', r'phone', r'tablet', r'tv', r'television',
                r'monitor', r'keyboard', r'mouse', r'headphone', r'speaker',
                r'camera', r'iphone', r'ipad', r'macbook', r'samsung', r'dell',
                r'hp', r'lenovo', r'asus', r'sony', r'lg', r'nintendo', r'xbox',
                r'playstation', r'ps\d', r'airpods', r'watch', r'smartwatch'
            ],
            'appliances': [
                r'refrigerator', r'washer', r'dryer', r'dishwasher', r'oven',
                r'microwave', r'blender', r'toaster', r'coffee\s*maker',
                r'vacuum', r'air\s*conditioner', r'heater', r'fan'
            ],
            'automotive': [
                r'tire', r'battery', r'oil', r'brake', r'engine', r'transmission',
                r'alternator', r'starter', r'radiator', r'muffler', r'exhaust'
            ],
            'tools': [
                r'drill', r'saw', r'hammer', r'screwdriver', r'wrench', r'pliers',
                r'level', r'measuring\s*tape', r'toolbox', r'generator'
            ]
        }

        # Date patterns
        self.date_patterns = [
            r'\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b',  # MM/DD/YYYY or MM-DD-YYYY
            r'\b\d{2,4}[/-]\d{1,2}[/-]\d{1,2}\b',  # YYYY/MM/DD or YYYY-MM-DD
            r'\b\d{1,2}\s+\w+\s+\d{2,4}\b',       # DD Month YYYY
            r'\b\w+\s+\d{1,2},?\s+\d{2,4}\b',     # Month DD, YYYY
        ]

        # Price patterns
        self.price_patterns = [
            r'\$\s*\d+[.,]\d{2}',                  # $XX.XX
            r'\d+[.,]\d{2}\s*\$',                  # XX.XX$
            r'total:?\s*\$?\s*\d+[.,]\d{2}',       # Total: $XX.XX
            r'amount:?\s*\$?\s*\d+[.,]\d{2}',      # Amount: $XX.XX
            r'subtotal:?\s*\$?\s*\d+[.,]\d{2}',    # Subtotal: $XX.XX
        ]

        # Serial number patterns
        self.serial_patterns = [
            r's[\/n]?:?\s*([a-z0-9]+)',           # S/N: XXXXXXX
            r'serial:?\s*([a-z0-9]+)',            # Serial: XXXXXXX
            r'sn:?\s*([a-z0-9]+)',                # SN: XXXXXXX
            r'model:?\s*([a-z0-9\-]+)',           # Model: XXXX-XXXX
        ]

    def preprocess_image(self, image_path: str, enhance: bool = True) -> Image.Image:
        """
        Preprocess image for better OCR results.

        Args:
            image_path: Path to the image file
            enhance: Whether to enhance image quality

        Returns:
            Processed PIL Image
        """
        try:
            # Open and convert to RGB
            image = Image.open(image_path).convert('RGB')

            if enhance:
                # Enhance contrast
                enhancer = ImageEnhance.Contrast(image)
                image = enhancer.enhance(1.5)

                # Enhance sharpness
                enhancer = ImageEnhance.Sharpness(image)
                image = enhancer.enhance(1.2)

                # Apply slight blur to reduce noise
                image = image.filter(ImageFilter.MedianFilter(size=3))

            return image

        except Exception as e:
            logger.error(f"Error preprocessing image {image_path}: {e}")
            raise

    def extract_text_from_image(self, image_path: str, lang: str = 'eng') -> str:
        """
        Extract text from receipt image using OCR.

        Args:
            image_path: Path to the image file
            lang: OCR language (default: English)

        Returns:
            Extracted text as string
        """
        try:
            # Preprocess image
            image = self.preprocess_image(image_path)

            # OCR configuration for better accuracy
            custom_config = r'--oem 3 --psm 6 -c tessedit_char_whitelist=0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,/:$-() '

            # Extract text
            text = pytesseract.image_to_string(image, lang=lang, config=custom_config)

            logger.info(f"Successfully extracted text from {image_path}")
            return text.strip()

        except Exception as e:
            logger.error(f"Error extracting text from {image_path}: {e}")
            raise

    def extract_dates(self, text: str) -> List[Dict[str, Any]]:
        """
        Extract and parse dates from text.

        Args:
            text: Input text to search for dates

        Returns:
            List of found dates with metadata
        """
        found_dates = []

        for pattern in self.date_patterns:
            matches = re.finditer(pattern, text, re.IGNORECASE)
            for match in matches:
                date_str = match.group().strip()

                try:
                    # Parse date using dateutil for flexibility
                    parsed_date = date_parser.parse(date_str, fuzzy=True)

                    found_dates.append({
                        'raw_text': date_str,
                        'parsed_date': parsed_date.isoformat(),
                        'date_only': parsed_date.strftime('%Y-%m-%d'),
                        'position': match.span(),
                        'confidence': self._calculate_date_confidence(date_str, parsed_date)
                    })

                except (ValueError, TypeError) as e:
                    logger.debug(f"Could not parse date '{date_str}': {e}")
                    continue

        # Sort by confidence and remove duplicates
        found_dates.sort(key=lambda x: x['confidence'], reverse=True)
        return self._remove_duplicate_dates(found_dates)

    def extract_prices(self, text: str) -> List[Dict[str, Any]]:
        """
        Extract prices and monetary amounts from text.

        Args:
            text: Input text to search for prices

        Returns:
            List of found prices with metadata
        """
        found_prices = []

        for pattern in self.price_patterns:
            matches = re.finditer(pattern, text, re.IGNORECASE)
            for match in matches:
                price_str = match.group().strip()

                # Extract numeric value
                numeric_match = re.search(r'\d+[.,]\d{2}', price_str)
                if numeric_match:
                    amount_str = numeric_match.group().replace(',', '.')
                    try:
                        amount = float(amount_str)

                        # Determine price type based on context
                        price_type = self._determine_price_type(price_str.lower())

                        found_prices.append({
                            'raw_text': price_str,
                            'amount': amount,
                            'currency': 'USD',  # Default to USD
                            'type': price_type,
                            'position': match.span(),
                            'confidence': self._calculate_price_confidence(price_str, price_type)
                        })

                    except ValueError:
                        continue

        # Sort by confidence and relevance
        found_prices.sort(key=lambda x: x['confidence'], reverse=True)
        return found_prices

    def extract_retailer_info(self, text: str) -> Dict[str, Any]:
        """
        Extract retailer/store information from text.

        Args:
            text: Input text to search for retailer info

        Returns:
            Dictionary with retailer information
        """
        retailer_info = {
            'name': None,
            'address': None,
            'phone': None,
            'confidence': 0.0
        }

        # Find retailer name
        text_lower = text.lower()
        for pattern in self.retailer_patterns:
            match = re.search(pattern, text_lower)
            if match:
                retailer_info['name'] = match.group().title()
                retailer_info['confidence'] = 0.8
                break

        # Extract phone numbers
        phone_pattern = r'\b\d{3}[-.]?\d{3}[-.]?\d{4}\b'
        phone_matches = re.findall(phone_pattern, text)
        if phone_matches:
            retailer_info['phone'] = phone_matches[0]

        # Extract address (basic implementation)
        address_pattern = r'\d+\s+\w+\s+(?:st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane|way|ct|court)\.?'
        address_matches = re.findall(address_pattern, text, re.IGNORECASE)
        if address_matches:
            retailer_info['address'] = address_matches[0]

        return retailer_info

    def extract_product_info(self, text: str) -> List[Dict[str, Any]]:
        """
        Extract product information from text.

        Args:
            text: Input text to search for product info

        Returns:
            List of found products with metadata
        """
        products = []

        # Use NLP if available
        if self.nlp:
            doc = self.nlp(text)

            # Extract named entities that might be products
            for ent in doc.ents:
                if ent.label_ in ['PRODUCT', 'ORG', 'WORK_OF_ART']:
                    category = self._classify_product(ent.text)
                    if category:
                        products.append({
                            'name': ent.text,
                            'category': category,
                            'confidence': 0.7,
                            'source': 'nlp_entity'
                        })

        # Pattern-based extraction
        for category, patterns in self.product_categories.items():
            for pattern in patterns:
                matches = re.finditer(pattern, text, re.IGNORECASE)
                for match in matches:
                    product_name = match.group().strip()

                    # Try to get more context around the match
                    start = max(0, match.start() - 20)
                    end = min(len(text), match.end() + 20)
                    context = text[start:end]

                    products.append({
                        'name': product_name,
                        'category': category,
                        'context': context.strip(),
                        'confidence': 0.6,
                        'source': 'pattern_match'
                    })

        # Remove duplicates and sort by confidence
        products = self._remove_duplicate_products(products)
        products.sort(key=lambda x: x['confidence'], reverse=True)

        return products

    def extract_serial_numbers(self, text: str) -> List[Dict[str, Any]]:
        """
        Extract serial numbers and model numbers from text.

        Args:
            text: Input text to search for serial numbers

        Returns:
            List of found serial numbers with metadata
        """
        serials = []

        for pattern in self.serial_patterns:
            matches = re.finditer(pattern, text, re.IGNORECASE)
            for match in matches:
                if len(match.groups()) > 0:
                    serial = match.group(1).strip()

                    # Validate serial number format
                    if self._validate_serial_number(serial):
                        serials.append({
                            'serial_number': serial,
                            'type': self._determine_serial_type(match.group(0)),
                            'raw_match': match.group(0),
                            'position': match.span(),
                            'confidence': self._calculate_serial_confidence(serial)
                        })

        # Sort by confidence
        serials.sort(key=lambda x: x['confidence'], reverse=True)
        return serials

    def parse_receipt_text(self, text: str) -> Dict[str, Any]:
        """
        Parse receipt text and extract all relevant warranty information.

        Args:
            text: Raw OCR text from receipt

        Returns:
            Structured dictionary with extracted information
        """
        logger.info("Parsing receipt text for warranty information")

        # Extract all components
        dates = self.extract_dates(text)
        prices = self.extract_prices(text)
        retailer = self.extract_retailer_info(text)
        products = self.extract_product_info(text)
        serials = self.extract_serial_numbers(text)

        # Determine purchase date (most likely date)
        purchase_date = None
        warranty_end_date = None

        if dates:
            # Filter dates to reasonable range (not too old, not in future)
            current_date = datetime.now()
            valid_dates = [
                d for d in dates
                if (current_date - datetime.fromisoformat(d['parsed_date'])).days <= 365 * 5  # Within 5 years
                and datetime.fromisoformat(d['parsed_date']) <= current_date  # Not in future
            ]

            if valid_dates:
                purchase_date = valid_dates[0]['parsed_date']

                # Estimate warranty end date (default 1 year)
                purchase_dt = datetime.fromisoformat(purchase_date)
                warranty_end_date = (purchase_dt + timedelta(days=365)).isoformat()

        # Determine total amount
        total_amount = None
        if prices:
            # Look for total, otherwise use highest amount
            total_prices = [p for p in prices if p['type'] == 'total']
            if total_prices:
                total_amount = total_prices[0]['amount']
            elif prices:
                total_amount = max(prices, key=lambda x: x['amount'])['amount']

        # Structure the results
        result = {
            'extraction_metadata': {
                'timestamp': datetime.now().isoformat(),
                'text_length': len(text),
                'extraction_confidence': self._calculate_overall_confidence(
                    dates, prices, retailer, products, serials
                )
            },
            'purchase_info': {
                'purchase_date': purchase_date,
                'warranty_start_date': purchase_date,
                'warranty_end_date': warranty_end_date,
                'total_amount': total_amount,
                'currency': 'USD'
            },
            'retailer_info': retailer,
            'products': products[:5],  # Limit to top 5 products
            'serial_numbers': serials[:3],  # Limit to top 3 serials
            'all_dates': dates,
            'all_prices': prices,
            'raw_text': text,
            'text_preview': text[:500] + '...' if len(text) > 500 else text
        }

        logger.info(f"Receipt parsing completed with confidence: {result['extraction_metadata']['extraction_confidence']:.2f}")
        return result

    def process_receipt(self, image_path: str, output_path: Optional[str] = None) -> Dict[str, Any]:
        """
        Complete receipt processing pipeline.

        Args:
            image_path: Path to receipt image
            output_path: Optional path to save results JSON

        Returns:
            Structured receipt data
        """
        logger.info(f"Processing receipt: {image_path}")

        try:
            # Validate input file
            if not os.path.exists(image_path):
                raise FileNotFoundError(f"Image file not found: {image_path}")

            # Extract text
            raw_text = self.extract_text_from_image(image_path)

            if not raw_text.strip():
                raise ValueError("No text could be extracted from the image")

            # Parse text
            result = self.parse_receipt_text(raw_text)

            # Add file metadata
            result['file_metadata'] = {
                'file_path': image_path,
                'file_name': os.path.basename(image_path),
                'file_size': os.path.getsize(image_path),
                'processing_date': datetime.now().isoformat()
            }

            # Save results if requested
            if output_path:
                with open(output_path, 'w', encoding='utf-8') as f:
                    json.dump(result, f, indent=2, ensure_ascii=False)
                logger.info(f"Results saved to: {output_path}")

            return result

        except Exception as e:
            logger.error(f"Error processing receipt {image_path}: {e}")
            raise

    # Helper methods for confidence calculations and validation

    def _calculate_date_confidence(self, date_str: str, parsed_date: datetime) -> float:
        """Calculate confidence score for extracted date."""
        confidence = 0.5  # Base confidence

        # Higher confidence for standard formats
        if re.match(r'\d{1,2}[/-]\d{1,2}[/-]\d{4}', date_str):
            confidence += 0.3

        # Check if date is reasonable
        current_date = datetime.now()
        days_diff = abs((current_date - parsed_date).days)

        if days_diff <= 365:  # Within last year
            confidence += 0.2
        elif days_diff <= 365 * 2:  # Within last 2 years
            confidence += 0.1

        return min(confidence, 1.0)

    def _calculate_price_confidence(self, price_str: str, price_type: str) -> float:
        """Calculate confidence score for extracted price."""
        confidence = 0.5

        if price_type == 'total':
            confidence += 0.3
        elif price_type == 'subtotal':
            confidence += 0.2

        if '$' in price_str:
            confidence += 0.1

        return min(confidence, 1.0)

    def _calculate_serial_confidence(self, serial: str) -> float:
        """Calculate confidence score for serial number."""
        confidence = 0.5

        # Length-based confidence
        if 6 <= len(serial) <= 20:
            confidence += 0.2

        # Alphanumeric mix is common
        has_letters = bool(re.search(r'[a-zA-Z]', serial))
        has_numbers = bool(re.search(r'\d', serial))

        if has_letters and has_numbers:
            confidence += 0.2

        return min(confidence, 1.0)

    def _calculate_overall_confidence(self, dates: List, prices: List,
                                     retailer: Dict, products: List, serials: List) -> float:
        """Calculate overall extraction confidence."""
        scores = []

        if dates:
            scores.append(dates[0]['confidence'])
        if prices:
            scores.append(prices[0]['confidence'])
        if retailer['confidence'] > 0:
            scores.append(retailer['confidence'])
        if products:
            scores.append(products[0]['confidence'])
        if serials:
            scores.append(serials[0]['confidence'])

        return sum(scores) / len(scores) if scores else 0.0

    def _determine_price_type(self, price_str: str) -> str:
        """Determine the type of price (total, subtotal, etc.)."""
        if 'total' in price_str:
            return 'total'
        elif 'subtotal' in price_str:
            return 'subtotal'
        elif 'tax' in price_str:
            return 'tax'
        elif 'amount' in price_str:
            return 'amount'
        else:
            return 'unknown'

    def _determine_serial_type(self, match_text: str) -> str:
        """Determine the type of serial number."""
        match_lower = match_text.lower()
        if 'model' in match_lower:
            return 'model'
        elif 'serial' in match_lower or 's/n' in match_lower:
            return 'serial'
        else:
            return 'identifier'

    def _classify_product(self, product_name: str) -> Optional[str]:
        """Classify product into category."""
        name_lower = product_name.lower()

        for category, patterns in self.product_categories.items():
            for pattern in patterns:
                if re.search(pattern, name_lower):
                    return category

        return None

    def _validate_serial_number(self, serial: str) -> bool:
        """Validate if string looks like a valid serial number."""
        # Basic validation rules
        if len(serial) < 3 or len(serial) > 50:
            return False

        # Should contain alphanumeric characters
        if not re.match(r'^[a-zA-Z0-9\-]+$', serial):
            return False

        # Should not be all numbers or all letters (usually)
        if serial.isdigit() and len(serial) < 6:
            return False
        if serial.isalpha() and len(serial) < 4:
            return False

        return True

    def _remove_duplicate_dates(self, dates: List[Dict]) -> List[Dict]:
        """Remove duplicate dates based on parsed date."""
        seen_dates = set()
        unique_dates = []

        for date_info in dates:
            date_key = date_info['date_only']
            if date_key not in seen_dates:
                seen_dates.add(date_key)
                unique_dates.append(date_info)

        return unique_dates

    def _remove_duplicate_products(self, products: List[Dict]) -> List[Dict]:
        """Remove duplicate products based on name."""
        seen_products = set()
        unique_products = []

        for product in products:
            product_key = product['name'].lower().strip()
            if product_key not in seen_products:
                seen_products.add(product_key)
                unique_products.append(product)

        return unique_products


def main():
    """Main function for command-line usage."""
    import argparse

    parser = argparse.ArgumentParser(description='Extract warranty information from receipt images')
    parser.add_argument('image_path', help='Path to receipt image file')
    parser.add_argument('--output', '-o', help='Output JSON file path')
    parser.add_argument('--tesseract-path', help='Path to tesseract executable')
    parser.add_argument('--language', default='eng', help='OCR language (default: eng)')
    parser.add_argument('--verbose', '-v', action='store_true', help='Verbose logging')

    args = parser.parse_args()

    if args.verbose:
        logging.getLogger().setLevel(logging.DEBUG)

    try:
        # Initialize extractor
        extractor = ReceiptExtractor(tesseract_path=args.tesseract_path)

        # Process receipt
        result = extractor.process_receipt(args.image_path, args.output)

        # Print summary
        print("\n" + "="*50)
        print("RECEIPT PROCESSING RESULTS")
        print("="*50)

        confidence = result['extraction_metadata']['extraction_confidence']
        print(f"Overall Confidence: {confidence:.2f}")

        purchase_info = result['purchase_info']
        if purchase_info['purchase_date']:
            print(f"Purchase Date: {purchase_info['purchase_date'][:10]}")
        if purchase_info['total_amount']:
            print(f"Total Amount: ${purchase_info['total_amount']:.2f}")

        retailer = result['retailer_info']
        if retailer['name']:
            print(f"Retailer: {retailer['name']}")

        if result['products']:
            print(f"Products Found: {len(result['products'])}")
            for i, product in enumerate(result['products'][:3], 1):
                print(f"  {i}. {product['name']} ({product['category']})")

        if result['serial_numbers']:
            print(f"Serial Numbers: {len(result['serial_numbers'])}")
            for serial in result['serial_numbers']:
                print(f"  {serial['type'].title()}: {serial['serial_number']}")

        print("\n" + "="*50)

        if confidence < 0.5:
            print("⚠️  Low confidence extraction. Consider:")
            print("   - Improving image quality")
            print("   - Better lighting when photographing receipt")
            print("   - Ensuring receipt is flat and fully visible")

    except Exception as e:
        logger.error(f"Processing failed: {e}")
        return 1

    return 0


if __name__ == '__main__':
    exit(main())
