# WarrantyChain API Documentation

## Overview

The WarrantyChain API provides RESTful endpoints for interacting with the blockchain warranty tracking system. This API serves as the bridge between the frontend application and the smart contracts, handling warranty registration, transfers, and queries.

**Base URL:** `http://localhost:3000/api` (development)
**Version:** 1.0.0
**Content-Type:** `application/json`

## Authentication

Currently, the API operates without traditional authentication. Blockchain operations require wallet signatures for transaction authorization. Web3 wallet connection handles user identity through wallet addresses.

## Rate Limiting

- **Development:** 100 requests per 15 minutes per IP
- **Production:** 1000 requests per 15 minutes per IP

## Error Responses

All API endpoints return consistent error responses in the following format:

```json
{
  "error": "Error message description",
  "code": "ERROR_CODE",
  "details": {
    "field": "Additional error details"
  }
}
```

### Common HTTP Status Codes

- `200 OK` - Request successful
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid request parameters
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `409 Conflict` - Resource conflict (e.g., duplicate warranty)
- `500 Internal Server Error` - Server error

## Endpoints

### Health Check

#### GET `/health`

Check the API health status and system information.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2023-12-01T10:00:00.000Z",
  "contract": "0x1234567890123456789012345678901234567890",
  "wallet": "0x0987654321098765432109876543210987654321"
}
```

---

### Warranty Registration

#### POST `/register`

Register a new warranty on the blockchain.

**Content-Type:** `multipart/form-data`

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `serial` | string | Yes | Product serial number |
| `startTimestamp` | number | Yes | Warranty start timestamp (Unix) |
| `endTimestamp` | number | Yes | Warranty end timestamp (Unix) |
| `owner` | string | Yes | Owner's wallet address |
| `productName` | string | No | Product name |
| `manufacturer` | string | No | Manufacturer name |
| `receipt` | file | No | Receipt image (JPEG, PNG, PDF) |

**Example Request:**
```bash
curl -X POST http://localhost:3000/api/register \
  -F "serial=ABC123456" \
  -F "startTimestamp=1701432000" \
  -F "endTimestamp=1732968000" \
  -F "owner=0x1234567890123456789012345678901234567890" \
  -F "productName=MacBook Pro 16" \
  -F "manufacturer=Apple" \
  -F "receipt=@receipt.jpg"
```

**Success Response (201):**
```json
{
  "success": true,
  "warrantyId": "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
  "transactionHash": "0x9876543210987654321098765432109876543210987654321098765432109876",
  "metadataURI": "ipfs://QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "blockNumber": 12345678,
  "gasUsed": "89234",
  "metadata": {
    "serial": "ABC123456",
    "productName": "MacBook Pro 16",
    "manufacturer": "Apple",
    "registeredAt": "2023-12-01T10:00:00.000Z",
    "owner": "0x1234567890123456789012345678901234567890",
    "startTimestamp": 1701432000,
    "endTimestamp": 1732968000
  }
}
```

**Error Responses:**
- `400` - Invalid input parameters
- `409` - Warranty already registered
- `500` - Smart contract or server error

---

### Warranty Transfer

#### POST `/transfer`

Transfer warranty ownership to a new address.

**Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `warrantyId` | string | Yes | Warranty ID (bytes32) |
| `newOwner` | string | Yes | New owner's wallet address |
| `currentOwnerPrivateKey` | string | No | Current owner's private key for signing |

**Example Request:**
```json
{
  "warrantyId": "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
  "newOwner": "0x9876543210987654321098765432109876543210",
  "currentOwnerPrivateKey": "0x..."
}
```

**Success Response (200):**
```json
{
  "success": true,
  "warrantyId": "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
  "newOwner": "0x9876543210987654321098765432109876543210",
  "transactionHash": "0x1111222233334444555566667777888899990000aaaabbbbccccddddeeeeffff",
  "blockNumber": 12345679,
  "gasUsed": "45123"
}
```

**Error Responses:**
- `400` - Invalid parameters
- `403` - Not warranty owner
- `404` - Warranty not found
- `500` - Transaction failed

---

### View Warranty

#### GET `/warranty/:id`

Get warranty information by ID.

**Parameters:**
- `id` (path) - Warranty ID (bytes32)

**Example Request:**
```bash
curl http://localhost:3000/api/warranty/0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890
```

**Success Response (200):**
```json
{
  "warrantyId": "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
  "owner": "0x1234567890123456789012345678901234567890",
  "startTimestamp": "1701432000",
  "endTimestamp": "1732968000",
  "metadataURI": "ipfs://QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
  "isActive": true,
  "startDate": "2023-12-01T10:00:00.000Z",
  "endDate": "2024-12-01T10:00:00.000Z"
}
```

**Error Responses:**
- `404` - Warranty not found
- `500` - Query failed

---

### Get Warranties by Owner

#### GET `/warranties/owner/:address`

Get all warranties owned by a specific address.

**Parameters:**
- `address` (path) - Owner's wallet address

**Example Request:**
```bash
curl http://localhost:3000/api/warranties/owner/0x1234567890123456789012345678901234567890
```

**Success Response (200):**
```json
{
  "owner": "0x1234567890123456789012345678901234567890",
  "warranties": [
    {
      "warrantyId": "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
      "productName": "MacBook Pro 16",
      "isActive": true,
      "endDate": "2024-12-01T10:00:00.000Z"
    }
  ],
  "message": "Event indexing not implemented in this version. Use a subgraph or event logs for production."
}
```

**Note:** Full implementation requires event indexing or subgraph integration for efficient querying.

---

### Contract Information

#### GET `/contract-info`

Get blockchain and smart contract information.

**Example Request:**
```bash
curl http://localhost:3000/api/contract-info
```

**Success Response (200):**
```json
{
  "contractAddress": "0x1234567890123456789012345678901234567890",
  "network": {
    "name": "polygon",
    "chainId": "137"
  },
  "deployer": "0x0987654321098765432109876543210987654321",
  "deployerBalance": "1.5",
  "blockNumber": 12345678
}
```

## Smart Contract Integration

### Contract ABI

The API interacts with the following smart contract functions:

```solidity
function registerWarranty(
    bytes32 warrantyId,
    address owner,
    uint256 startTimestamp,
    uint256 endTimestamp,
    string calldata metadataURI
) external

function transferWarranty(
    bytes32 warrantyId,
    address newOwner
) external

function getWarranty(bytes32 warrantyId)
    external view returns (
        address owner,
        uint256 startTimestamp,
        uint256 endTimestamp,
        string memory metadataURI
    )
```

### Events

The smart contract emits the following events:

```solidity
event WarrantyRegistered(
    bytes32 indexed warrantyId,
    address indexed owner,
    uint256 startTimestamp,
    uint256 endTimestamp,
    string metadataURI
)

event WarrantyTransferred(
    bytes32 indexed warrantyId,
    address indexed from,
    address indexed to
)
```

## File Upload

### Supported Formats
- **Images:** JPEG, PNG, GIF
- **Documents:** PDF
- **Size Limit:** 10MB per file

### IPFS Integration

Receipt files are uploaded to IPFS for decentralized storage:

1. File is processed and validated
2. File is uploaded to IPFS network
3. IPFS hash is included in warranty metadata
4. Original file is cleaned up from server

### Metadata URI Format

```
ipfs://QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG
```

## Data Validation

### Warranty ID Generation

Warranty IDs are generated using:
```javascript
const warrantyId = ethers.keccak256(
  ethers.toUtf8Bytes(JSON.stringify(warrantyData) + Date.now() + Math.random())
)
```

### Address Validation

All Ethereum addresses are validated using:
```javascript
ethers.isAddress(address)
```

### Timestamp Validation

Timestamps must be:
- Valid Unix timestamps
- Start timestamp < End timestamp
- Not in the distant past (> 5 years ago)
- Not in the future for start dates

## Error Handling

### Smart Contract Errors

Common smart contract revert reasons:
- `"Already registered"` - Warranty ID already exists
- `"Not exist"` - Warranty not found
- `"Not owner"` - Insufficient permissions

### Network Errors

- **Connection Timeout:** Retry with exponential backoff
- **Gas Estimation Failed:** Increase gas limit
- **Transaction Reverted:** Check contract state and parameters

## Rate Limiting

Rate limiting is implemented using a sliding window algorithm:

```javascript
// Development
windowMs: 15 * 60 * 1000, // 15 minutes
max: 100 // requests per window

// Production
windowMs: 15 * 60 * 1000, // 15 minutes
max: 1000 // requests per window
```

## Monitoring

### Metrics Tracked

- **Request Count:** Total API requests
- **Response Time:** Average response times per endpoint
- **Error Rate:** Percentage of failed requests
- **Contract Interactions:** Successful/failed transactions
- **File Uploads:** Upload success rate and sizes

### Health Endpoints

The `/health` endpoint provides system status:
- API server status
- Blockchain connection status
- Contract deployment verification
- Current block number

## Security Considerations

### Input Sanitization
- All inputs are validated and sanitized
- File uploads are restricted by type and size
- XSS protection through proper encoding

### Access Control
- Warranty transfers require owner authorization
- Private key handling for authorized operations
- Rate limiting prevents abuse

### Data Privacy
- Minimal on-chain data storage
- Sensitive documents stored on IPFS
- No personal information in smart contracts

## SDK Integration

### JavaScript/TypeScript

```javascript
const api = new WarrantyChainAPI('http://localhost:3000/api');

// Register warranty
const result = await api.registerWarranty({
  serial: 'ABC123',
  owner: '0x...',
  startTimestamp: Date.now() / 1000,
  endTimestamp: Date.now() / 1000 + 31536000,
  receipt: fileObject
});

// Transfer warranty
await api.transferWarranty(warrantyId, newOwnerAddress);

// Get warranty info
const warranty = await api.getWarranty(warrantyId);
```

### Python

```python
import requests

api_base = "http://localhost:3000/api"

# Register warranty
response = requests.post(f"{api_base}/register", data={
    "serial": "ABC123",
    "owner": "0x...",
    "startTimestamp": int(time.time()),
    "endTimestamp": int(time.time()) + 31536000
})

warranty_data = response.json()
```

## Changelog

### Version 1.0.0
- Initial API implementation
- Basic warranty CRUD operations
- File upload support
- Smart contract integration
- Error handling and validation
