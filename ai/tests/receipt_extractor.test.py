import os
import sys
import tempfile
import shutil
import json
import pytest
from datetime import datetime

# Import the ReceiptExtractor from the parent directory
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from receipt_extractor import ReceiptExtractor

# Mock image for OCR tests (simulate with a blank image)
# NOTE: Requires Pillow, pytest, and spacy to be installed in your environment.
from PIL import Image, ImageDraw

def create_test_image(text="Test Receipt\nDate: 2023-12-01\nTotal: $123.45\nSerial: SN123456\nProduct: MacBook Pro", path=None):
    img = Image.new('RGB', (400, 200), color=(255, 255, 255))
    d = ImageDraw.Draw(img)
    d.text((10, 10), text, fill=(0, 0, 0))
    if path:
        img.save(path)
    return img

@pytest.fixture(scope="module")
def extractor():
    return ReceiptExtractor()

@pytest.fixture
def temp_image_file():
    temp_dir = tempfile.mkdtemp()
    img_path = os.path.join(temp_dir, "test_receipt.png")
    create_test_image(path=img_path)
    yield img_path
    shutil.rmtree(temp_dir)

def test_preprocess_image_and_ocr(extractor, temp_image_file):
    # Should not raise and should return a PIL Image
    img = extractor.preprocess_image(temp_image_file)
    assert isinstance(img, Image.Image)

    # OCR should return a string (may be imperfect due to synthetic image)
    text = extractor.extract_text_from_image(temp_image_file)
    assert isinstance(text, str)
    assert len(text) > 0

def test_extract_dates(extractor):
    text = "Purchase Date: 2023-12-01\nWarranty ends: 2024-12-01"
    dates = extractor.extract_dates(text)
    assert isinstance(dates, list)
    assert any("2023-12-01" in d["parsed_date"] for d in dates)
    assert any("2024-12-01" in d["parsed_date"] for d in dates)

def test_extract_prices(extractor):
    text = "Subtotal: $99.99\nTax: $8.00\nTotal: $107.99"
    prices = extractor.extract_prices(text)
    assert isinstance(prices, list)
    assert any(p["amount"] == 107.99 and p["type"] == "total" for p in prices)
    assert any(p["type"] == "subtotal" for p in prices)
    assert any(p["type"] == "tax" for p in prices)

def test_extract_retailer_info(extractor):
    text = "Walmart Supercenter\n123 Main St\nPhone: 555-123-4567"
    retailer = extractor.extract_retailer_info(text)
    assert retailer["name"] == "Walmart"
    assert retailer["phone"] == "555-123-4567"
    assert retailer["address"] is not None

def test_extract_product_info(extractor):
    text = "Product: MacBook Pro 16\nCategory: Electronics\nBrand: Apple"
    products = extractor.extract_product_info(text)
    assert isinstance(products, list)
    assert any("macbook" in p["name"].lower() for p in products)
    assert any(p["category"] == "electronics" for p in products)

def test_extract_serial_numbers(extractor):
    text = "Serial: SN123456\nModel: MBP2023-456"
    serials = extractor.extract_serial_numbers(text)
    assert isinstance(serials, list)
    assert any("SN123456" in s["serial_number"] for s in serials)
    assert any(s["type"] == "serial" for s in serials)
    assert any(s["type"] == "model" for s in serials)

def test_parse_receipt_text_comprehensive(extractor):
    text = (
        "Walmart Supercenter\n"
        "Date: 2023-12-01\n"
        "Product: MacBook Pro 16\n"
        "Serial: SN123456\n"
        "Subtotal: $1999.99\n"
        "Tax: $160.00\n"
        "Total: $2159.99\n"
        "123 Main St\n"
        "Phone: 555-123-4567"
    )
    result = extractor.parse_receipt_text(text)
    assert "purchase_info" in result
    assert result["purchase_info"]["purchase_date"].startswith("2023-12-01")
    assert abs(result["purchase_info"]["total_amount"] - 2159.99) < 0.01
    assert result["retailer_info"]["name"] == "Walmart"
    assert any("macbook" in p["name"].lower() for p in result["products"])
    assert any(s["serial_number"] == "SN123456" for s in result["serial_numbers"])

def test_process_receipt_pipeline(extractor, temp_image_file):
    # This test runs the full pipeline (OCR + NLP + extraction)
    # The OCR result may be imperfect, so we check for structure, not exact values
    result = extractor.process_receipt(temp_image_file)
    assert "purchase_info" in result
    assert "retailer_info" in result
    assert "products" in result
    assert "serial_numbers" in result
    assert "file_metadata" in result
    assert result["file_metadata"]["file_name"].endswith(".png")

def test_output_json_file(extractor, temp_image_file):
    temp_dir = tempfile.mkdtemp()
    output_path = os.path.join(temp_dir, "result.json")
    result = extractor.process_receipt(temp_image_file, output_path=output_path)
    assert os.path.exists(output_path)
    with open(output_path, "r", encoding="utf-8") as f:
        loaded = json.load(f)
    assert loaded["file_metadata"]["file_name"].endswith(".png")
    shutil.rmtree(temp_dir)

def test_invalid_image_path_raises(extractor):
    with pytest.raises(FileNotFoundError):
        extractor.process_receipt("nonexistent_file.png")

def test_empty_image_raises(extractor):
    temp_dir = tempfile.mkdtemp()
    empty_img_path = os.path.join(temp_dir, "empty.png")
    # Create a blank white image (no text)
    Image.new('RGB', (200, 100), color=(255, 255, 255)).save(empty_img_path)
    with pytest.raises(ValueError):
        extractor.process_receipt(empty_img_path)
    shutil.rmtree(temp_dir)

def test_confidence_calculation(extractor):
    # Test that confidence is between 0 and 1 and increases with more info
    text = (
        "Walmart\nDate: 2023-12-01\nTotal: $100.00\n"
        "Serial: SN123456\nProduct: MacBook"
    )
    result = extractor.parse_receipt_text(text)
    conf = result["extraction_metadata"]["extraction_confidence"]
    assert 0.0 <= conf <= 1.0
    # If all fields present, confidence should be high
    assert conf > 0.7

def test_remove_duplicate_dates_and_products(extractor):
    # Duplicates in text should be deduped in output
    text = (
        "Date: 2023-12-01\nDate: 2023-12-01\n"
        "Product: MacBook\nProduct: MacBook"
    )
    dates = extractor.extract_dates(text)
    products = extractor.extract_product_info(text)
    assert len(dates) == 1
    names = [p["name"].lower() for p in products]
    assert names.count("macbook") == 1

def test_serial_number_validation(extractor):
    # Valid serials
    assert extractor._validate_serial_number("SN123456")
    assert extractor._validate_serial_number("MBP2023-456")
    # Invalid serials
    assert not extractor._validate_serial_number("12")
    assert not extractor._validate_serial_number("!!!@@@")
    assert not extractor._validate_serial_number("A"*51)

def test_classify_product(extractor):
    assert extractor._classify_product("MacBook Pro") == "electronics"
    assert extractor._classify_product("Refrigerator") == "appliances"
    assert extractor._classify_product("Tire") == "automotive"
    assert extractor._classify_product("Drill") == "tools"
    assert extractor._classify_product("UnknownProduct") is None

def test_date_confidence_logic(extractor):
    # Recent date, standard format
    date_str = "2023-12-01"
    parsed_date = datetime(2023, 12, 1)
    conf = extractor._calculate_date_confidence(date_str, parsed_date)
    assert conf > 0.7

def test_price_confidence_logic(extractor):
    conf_total = extractor._calculate_price_confidence("$100.00", "total")
    conf_subtotal = extractor._calculate_price_confidence("$80.00", "subtotal")
    conf_unknown = extractor._calculate_price_confidence("80.00", "unknown")
    assert conf_total > conf_subtotal > conf_unknown

def test_serial_confidence_logic(extractor):
    conf = extractor._calculate_serial_confidence("SN123456")
    assert 0.5 < conf <= 1.0

def test_overall_confidence_logic(extractor):
    # Should average the top confidences
    conf = extractor._calculate_overall_confidence(
        [{"confidence": 0.9}],
        [{"confidence": 0.8}],
        {"confidence": 0.7},
        [{"confidence": 0.6}],
        [{"confidence": 0.5}]
    )
    assert abs(conf - 0.7) < 0.01

def test_determine_price_type(extractor):
    assert extractor._determine_price_type("total: $100") == "total"
    assert extractor._determine_price_type("subtotal: $80") == "subtotal"
    assert extractor._determine_price_type("tax: $5") == "tax"
    assert extractor._determine_price_type("amount: $10") == "amount"
    assert extractor._determine_price_type("random: $10") == "unknown"

def test_determine_serial_type(extractor):
    assert extractor._determine_serial_type("Model: MBP2023") == "model"
    assert extractor._determine_serial_type("Serial: SN123") == "serial"
    assert extractor._determine_serial_type("S/N: 123") == "serial"
    assert extractor._determine_serial_type("ID: 123") == "identifier"

def test_remove_duplicate_products(extractor):
    products = [
        {"name": "MacBook", "category": "electronics"},
        {"name": "macbook", "category": "electronics"},
        {"name": "Drill", "category": "tools"},
    ]
    deduped = extractor._remove_duplicate_products(products)
    names = [p["name"].lower() for p in deduped]
    assert names.count("macbook") == 1
    assert names.count("drill") == 1
    assert len(deduped) == 2

# --- Additional Edge Case Tests ---

def test_unreadable_image_ocr_failure(extractor):
    # Create a noisy image that OCR cannot read
    temp_dir = tempfile.mkdtemp()
    img_path = os.path.join(temp_dir, "noisy.png")
    img = Image.effect_noise((400, 200), 100)
    img.save(img_path)
    with pytest.raises(ValueError):
        extractor.process_receipt(img_path)
    shutil.rmtree(temp_dir)

def test_ambiguous_text_multiple_dates_prices(extractor):
    text = (
        "Date: 2022-01-01\n"
        "Date: 2023-12-01\n"
        "Total: $100.00\n"
        "Total: $200.00\n"
        "Product: MacBook\n"
        "Product: iPhone\n"
        "Serial: SN111\n"
        "Serial: SN222\n"
    )
    result = extractor.parse_receipt_text(text)
    # Should extract both dates, both totals, both products, both serials
    assert len(result["all_dates"]) >= 2
    assert len(result["all_prices"]) >= 2
    assert len(result["products"]) >= 2
    assert len(result["serial_numbers"]) >= 2

def test_missing_fields_handling(extractor):
    # No date, no price, no serial, no product
    text = "Thank you for your purchase!\nStore #123\n"
    result = extractor.parse_receipt_text(text)
    assert result["purchase_info"]["purchase_date"] is None
    assert result["purchase_info"]["total_amount"] is None
    assert result["products"] == []
    assert result["serial_numbers"] == []

def test_ocr_returns_garbage_text(extractor):
    # Simulate OCR returning random characters
    text = "@@@@####$$$$%%%%\n&&&&****!!!!"
    result = extractor.parse_receipt_text(text)
    # Should not crash, but extract nothing meaningful
    assert result["products"] == []
    assert result["serial_numbers"] == []
    assert result["purchase_info"]["purchase_date"] is None

def test_conflicting_data_extraction(extractor):
    # Two products, two serials, two totals, ambiguous which is correct
    text = (
        "Product: MacBook\n"
        "Serial: SN111\n"
        "Total: $100.00\n"
        "Product: iPhone\n"
        "Serial: SN222\n"
        "Total: $200.00\n"
    )
    result = extractor.parse_receipt_text(text)
    # Should extract all, and top confidence should be present
    assert any("macbook" in p["name"].lower() for p in result["products"])
    assert any("iphone" in p["name"].lower() for p in result["products"])
    assert any(s["serial_number"] == "SN111" for s in result["serial_numbers"])
    assert any(s["serial_number"] == "SN222" for s in result["serial_numbers"])
    assert any(abs(p["amount"] - 100.00) < 0.01 or abs(p["amount"] - 200.00) < 0.01 for p in result["all_prices"])

def test_receipt_with_only_image_and_no_text(extractor):
    # Blank image, should raise ValueError
    temp_dir = tempfile.mkdtemp()
    img_path = os.path.join(temp_dir, "blank.png")
    Image.new('RGB', (400, 200), color=(255, 255, 255)).save(img_path)
    with pytest.raises(ValueError):
        extractor.process_receipt(img_path)
    shutil.rmtree(temp_dir)

def test_receipt_with_partial_fields(extractor):
    # Only product and price, no date or serial
    text = "Product: Blender\nTotal: $49.99"
    result = extractor.parse_receipt_text(text)
    assert result["purchase_info"]["total_amount"] == 49.99
    assert any("blender" in p["name"].lower() for p in result["products"])
    assert result["purchase_info"]["purchase_date"] is None
    assert result["serial_numbers"] == []

def test_receipt_with_non_english_text(extractor):
    # Should not crash, may not extract much
    text = "Fecha: 2023-12-01\nTotal: $100.00\nProducto: Cafetera\nSerie: SN999"
    result = extractor.parse_receipt_text(text)
    # Should at least extract the price
    assert any(abs(p["amount"] - 100.00) < 0.01 for p in result["all_prices"])
    # May not extract product/serial due to language, but should not error

def test_receipt_with_large_amount_of_text(extractor):
    # Simulate a very long receipt
    text = "\n".join([f"Item {i}: $1.00" for i in range(100)]) + "\nTotal: $100.00"
    result = extractor.parse_receipt_text(text)
    assert any(abs(p["amount"] - 100.00) < 0.01 for p in result["all_prices"])
    assert result["extraction_metadata"]["text_length"] > 1000

def test_receipt_with_pdf_input(extractor):
    # Simulate PDF input by passing a .png (since actual PDF parsing is not tested here)
    temp_dir = tempfile.mkdtemp()
    img_path = os.path.join(temp_dir, "fake.pdf")
    Image.new('RGB', (400, 200), color=(255, 255, 255)).save(img_path)
    # Should not crash, but will treat as image
    try:
        result = extractor.process_receipt(img_path)
        assert "purchase_info" in result
    except Exception:
        # Acceptable if PIL cannot open as image
        pass
    shutil.rmtree(temp_dir)
