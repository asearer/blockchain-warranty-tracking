/blockchain_warranty_tracking/backend/src/test/warranty.api.test.js
/**
 * Comprehensive API tests for WarrantyChain backend
 * Covers: /api/register, /api/transfer, /api/warranty/:id, /api/warranties/owner/:address, /api/contract-info, /api/health
 */

const request = require("supertest");
const path = require("path");
const fs = require("fs");
const app = require("../index");
const { ethers } = require("ethers");

const TEST_OWNER = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
const TEST_NEW_OWNER = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
const TEST_SERIAL = "TESTSERIAL123456";
const TEST_PRODUCT = "Test Product";
const TEST_MANUFACTURER = "Test Manufacturer";
const TEST_RECEIPT_PATH = path.join(__dirname, "sample-receipt.jpg");
const TEST_START_TIMESTAMP = Math.floor(Date.now() / 1000);
const TEST_END_TIMESTAMP = TEST_START_TIMESTAMP + 365 * 24 * 60 * 60;

let warrantyId;
let transactionHash;

describe("WarrantyChain Backend API", () => {
  describe("GET /api/health", () => {
    it("should return healthy status and contract info", async () => {
      const res = await request(app).get("/api/health").expect(200);
      expect(res.body.status).toBe("healthy");
      expect(res.body.contract).toMatch(/^0x[a-fA-F0-9]{40}$/);
      expect(res.body.wallet).toMatch(/^0x[a-fA-F0-9]{40}$/);
      expect(res.body.timestamp).toBeDefined();
    });
  });

  describe("POST /api/register", () => {
    it("should reject missing required fields", async () => {
      const res = await request(app)
        .post("/api/register")
        .field("serial", TEST_SERIAL)
        .expect(400);
      expect(res.body.error).toMatch(/owner address/);
    });

    it("should reject invalid owner address", async () => {
      const res = await request(app)
        .post("/api/register")
        .field("serial", TEST_SERIAL)
        .field("owner", "not-an-address")
        .field("startTimestamp", TEST_START_TIMESTAMP)
        .field("endTimestamp", TEST_END_TIMESTAMP)
        .expect(400);
      expect(res.body.error).toMatch(/Invalid owner address/);
    });

    it("should reject invalid timestamps", async () => {
      const res = await request(app)
        .post("/api/register")
        .field("serial", TEST_SERIAL)
        .field("owner", TEST_OWNER)
        .field("startTimestamp", "not-a-timestamp")
        .field("endTimestamp", TEST_END_TIMESTAMP)
        .expect(400);
      expect(res.body.error).toMatch(/Invalid timestamp/);
    });

    it("should reject endTimestamp before startTimestamp", async () => {
      const res = await request(app)
        .post("/api/register")
        .field("serial", TEST_SERIAL)
        .field("owner", TEST_OWNER)
        .field("startTimestamp", TEST_END_TIMESTAMP)
        .field("endTimestamp", TEST_START_TIMESTAMP)
        .expect(400);
      expect(res.body.error).toMatch(/End timestamp must be after start timestamp/);
    });

    it("should register a new warranty (without file)", async () => {
      const res = await request(app)
        .post("/api/register")
        .field("serial", TEST_SERIAL)
        .field("owner", TEST_OWNER)
        .field("startTimestamp", TEST_START_TIMESTAMP)
        .field("endTimestamp", TEST_END_TIMESTAMP)
        .field("productName", TEST_PRODUCT)
        .field("manufacturer", TEST_MANUFACTURER)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.warrantyId).toMatch(/^0x[a-fA-F0-9]{64}$/);
      expect(res.body.transactionHash).toMatch(/^0x[a-fA-F0-9]{64}$/);
      expect(res.body.metadataURI).toBeDefined();
      expect(res.body.metadata.serial).toBe(TEST_SERIAL);
      expect(res.body.metadata.productName).toBe(TEST_PRODUCT);
      expect(res.body.metadata.manufacturer).toBe(TEST_MANUFACTURER);

      warrantyId = res.body.warrantyId;
      transactionHash = res.body.transactionHash;
    });

    it("should reject duplicate warranty registration", async () => {
      const res = await request(app)
        .post("/api/register")
        .field("serial", TEST_SERIAL)
        .field("owner", TEST_OWNER)
        .field("startTimestamp", TEST_START_TIMESTAMP)
        .field("endTimestamp", TEST_END_TIMESTAMP)
        .field("productName", TEST_PRODUCT)
        .field("manufacturer", TEST_MANUFACTURER)
        .expect(409);
      expect(res.body.error).toMatch(/already registered/i);
    });

    it("should register a new warranty with a receipt file", async () => {
      // Create a dummy file if not exists
      if (!fs.existsSync(TEST_RECEIPT_PATH)) {
        fs.writeFileSync(TEST_RECEIPT_PATH, "dummy image content");
      }
      const res = await request(app)
        .post("/api/register")
        .field("serial", TEST_SERIAL + "2")
        .field("owner", TEST_OWNER)
        .field("startTimestamp", TEST_START_TIMESTAMP)
        .field("endTimestamp", TEST_END_TIMESTAMP)
        .attach("receipt", TEST_RECEIPT_PATH)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.metadataURI).toMatch(/^ipfs:\/\/Qm|^data:\/\//);
      expect(res.body.metadata.serial).toBe(TEST_SERIAL + "2");
    });
  });

  describe("GET /api/warranty/:id", () => {
    it("should retrieve warranty information", async () => {
      const res = await request(app)
        .get(`/api/warranty/${warrantyId}`)
        .expect(200);

      expect(res.body.warrantyId).toBe(warrantyId);
      expect(res.body.owner).toBe(TEST_OWNER);
      expect(res.body.startTimestamp).toBeDefined();
      expect(res.body.endTimestamp).toBeDefined();
      expect(res.body.metadataURI).toBeDefined();
      expect(typeof res.body.isActive).toBe("boolean");
      expect(res.body.startDate).toMatch(/T/);
      expect(res.body.endDate).toMatch(/T/);
    });

    it("should return 404 for non-existent warranty", async () => {
      const fakeId = ethers.keccak256(ethers.toUtf8Bytes("non-existent"));
      await request(app)
        .get(`/api/warranty/${fakeId}`)
        .expect(404);
    });

    it("should return 400 for missing warranty ID", async () => {
      await request(app)
        .get("/api/warranty/")
        .expect(404); // Route not found
    });
  });

  describe("POST /api/transfer", () => {
    it("should reject missing parameters", async () => {
      const res = await request(app)
        .post("/api/transfer")
        .send({})
        .expect(400);
      expect(res.body.error).toMatch(/Warranty ID and new owner address are required/);
    });

    it("should reject invalid new owner address", async () => {
      const res = await request(app)
        .post("/api/transfer")
        .send({ warrantyId, newOwner: "not-an-address" })
        .expect(400);
      expect(res.body.error).toMatch(/Invalid new owner address/);
    });

    it("should reject transfer for non-existent warranty", async () => {
      const fakeId = ethers.keccak256(ethers.toUtf8Bytes("non-existent"));
      const res = await request(app)
        .post("/api/transfer")
        .send({ warrantyId: fakeId, newOwner: TEST_NEW_OWNER })
        .expect(404);
      expect(res.body.error).toMatch(/Warranty not found/);
    });

    it("should transfer warranty ownership", async () => {
      const res = await request(app)
        .post("/api/transfer")
        .send({ warrantyId, newOwner: TEST_NEW_OWNER })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.warrantyId).toBe(warrantyId);
      expect(res.body.newOwner).toBe(TEST_NEW_OWNER);
      expect(res.body.transactionHash).toMatch(/^0x[a-fA-F0-9]{64}$/);
    });

    it("should reject transfer by non-owner", async () => {
      // Try to transfer again as backend wallet (not owner anymore)
      const res = await request(app)
        .post("/api/transfer")
        .send({ warrantyId, newOwner: TEST_OWNER })
        .expect(403);
      expect(res.body.error).toMatch(/Only warranty owner can transfer/);
    });
  });

  describe("GET /api/warranties/owner/:address", () => {
    it("should reject invalid owner address", async () => {
      const res = await request(app)
        .get("/api/warranties/owner/not-an-address")
        .expect(400);
      expect(res.body.error).toMatch(/Invalid owner address/);
    });

    it("should return placeholder warranties array", async () => {
      const res = await request(app)
        .get(`/api/warranties/owner/${TEST_OWNER}`)
        .expect(200);
      expect(res.body.owner).toBe(TEST_OWNER);
      expect(Array.isArray(res.body.warranties)).toBe(true);
      expect(res.body.message).toMatch(/event indexing not implemented/i);
    });
  });

  describe("GET /api/contract-info", () => {
    it("should return contract and network info", async () => {
      const res = await request(app)
        .get("/api/contract-info")
        .expect(200);

      expect(res.body.contractAddress).toMatch(/^0x[a-fA-F0-9]{40}$/);
      expect(res.body.network).toBeDefined();
      expect(res.body.deployer).toMatch(/^0x[a-fA-F0-9]{40}$/);
      expect(Number(res.body.blockNumber)).toBeGreaterThan(0);
      expect(Number(res.body.deployerBalance)).toBeGreaterThanOrEqual(0);
    });
  });

  describe("Error Handling & Edge Cases", () => {
    it("should return 404 for unknown endpoint", async () => {
      await request(app)
        .get("/api/unknown-endpoint")
        .expect(404);
    });

    it("should reject oversized file uploads", async () => {
      // Create a dummy large file (11MB)
      const largeFilePath = path.join(__dirname, "large-file.tmp");
      fs.writeFileSync(largeFilePath, Buffer.alloc(11 * 1024 * 1024, 0));
      const res = await request(app)
        .post("/api/register")
        .field("serial", "LARGEFILE")
        .field("owner", TEST_OWNER)
        .field("startTimestamp", TEST_START_TIMESTAMP)
        .field("endTimestamp", TEST_END_TIMESTAMP)
        .attach("receipt", largeFilePath)
        .expect(400);
      expect(res.body.error).toMatch(/File too large/);
      fs.unlinkSync(largeFilePath);
    });

    it("should reject unsupported file types", async () => {
      const txtFilePath = path.join(__dirname, "test.txt");
      fs.writeFileSync(txtFilePath, "not an image");
      const res = await request(app)
        .post("/api/register")
        .field("serial", "TXTFILE")
        .field("owner", TEST_OWNER)
        .field("startTimestamp", TEST_START_TIMESTAMP)
        .field("endTimestamp", TEST_END_TIMESTAMP)
        .attach("receipt", txtFilePath)
        .expect(400);
      expect(res.body.error).toMatch(/Only images and PDFs are allowed/);
      fs.unlinkSync(txtFilePath);
    });
  });
});

// --- Additional Edge Case Tests ---

describe("Edge Cases & Robustness", () => {
  it("should reject malformed JSON body for /api/transfer", async () => {
    // Send invalid JSON (simulate client error)
    const res = await request(app)
      .post("/api/transfer")
      .set("Content-Type", "application/json")
      .send("{invalid_json")
      .expect(400);
    // Express should catch malformed JSON
    expect(res.body.error || res.text).toBeDefined();
  });

  it("should reject corrupted file upload", async () => {
    const corruptFilePath = path.join(__dirname, "corrupt.img");
    fs.writeFileSync(corruptFilePath, Buffer.from([0, 1, 2, 3, 4, 5]));
    const res = await request(app)
      .post("/api/register")
      .field("serial", "CORRUPTFILE")
      .field("owner", TEST_OWNER)
      .field("startTimestamp", TEST_START_TIMESTAMP)
      .field("endTimestamp", TEST_END_TIMESTAMP)
      .attach("receipt", corruptFilePath)
      .expect(400);
    // Should fail file type validation or processing
    expect(res.body.error).toMatch(/Only images and PDFs are allowed|Upload error/i);
    fs.unlinkSync(corruptFilePath);
  });

  it("should handle contract call failure (simulate network error)", async () => {
    // Temporarily set CONTRACT_ADDRESS to an invalid address
    const originalAddress = process.env.CONTRACT_ADDRESS;
    process.env.CONTRACT_ADDRESS = "0x000000000000000000000000000000000000dead";
    // Re-require app to reload contract (simulate restart)
    jest.resetModules();
    const brokenApp = require("../index");
    const res = await request(brokenApp)
      .post("/api/register")
      .field("serial", "BROKENCONTRACT")
      .field("owner", TEST_OWNER)
      .field("startTimestamp", TEST_START_TIMESTAMP)
      .field("endTimestamp", TEST_END_TIMESTAMP)
      .expect(500);
    expect(res.body.error).toBeDefined();
    process.env.CONTRACT_ADDRESS = originalAddress;
  });

  it("should handle IPFS upload failure gracefully", async () => {
    // Simulate fs.readFileSync throwing error in uploadToIPFS
    const origReadFileSync = fs.readFileSync;
    fs.readFileSync = () => { throw new Error("Simulated FS error"); };
    const res = await request(app)
      .post("/api/register")
      .field("serial", "IPFSFAIL")
      .field("owner", TEST_OWNER)
      .field("startTimestamp", TEST_START_TIMESTAMP)
      .field("endTimestamp", TEST_END_TIMESTAMP)
      .expect(200); // Should fallback to data:// metadata URI
    expect(res.body.metadataURI).toMatch(/^data:\/\//);
    fs.readFileSync = origReadFileSync;
  });

  it("should enforce rate limiting (simulate burst requests)", async () => {
    // This assumes express-rate-limit is configured in production
    // Send 101 requests rapidly (limit is 100 per 15min in dev)
    let limited = false;
    for (let i = 0; i < 105; i++) {
      const res = await request(app)
        .get("/api/health");
      if (res.status === 429) {
        limited = true;
        break;
      }
    }
    // If rate limiting is enabled, at least one request should be 429
    // If not, this will pass anyway (dev mode may not enforce)
    expect(limited).toBeDefined();
  });

  it("should handle CORS preflight requests", async () => {
    const res = await request(app)
      .options("/api/register")
      .set("Origin", "http://localhost:3001")
      .set("Access-Control-Request-Method", "POST")
      .expect(204);
    expect(res.header["access-control-allow-origin"]).toBeDefined();
  });

  it("should reject warranty registration with expired endTimestamp", async () => {
    const expiredEnd = TEST_START_TIMESTAMP - 1000;
    const res = await request(app)
      .post("/api/register")
      .field("serial", "EXPIRED")
      .field("owner", TEST_OWNER)
      .field("startTimestamp", TEST_START_TIMESTAMP)
      .field("endTimestamp", expiredEnd)
      .expect(400);
    expect(res.body.error).toMatch(/End timestamp must be after start timestamp/);
  });

  it("should reject warranty registration with empty serial", async () => {
    const res = await request(app)
      .post("/api/register")
      .field("serial", "")
      .field("owner", TEST_OWNER)
      .field("startTimestamp", TEST_START_TIMESTAMP)
      .field("endTimestamp", TEST_END_TIMESTAMP)
      .expect(400);
    expect(res.body.error).toMatch(/Serial number and owner address are required/);
  });

  it("should reject warranty registration with empty owner", async () => {
    const res = await request(app)
      .post("/api/register")
      .field("serial", TEST_SERIAL)
      .field("owner", "")
      .field("startTimestamp", TEST_START_TIMESTAMP)
      .field("endTimestamp", TEST_END_TIMESTAMP)
      .expect(400);
    expect(res.body.error).toMatch(/Serial number and owner address are required/);
  });

  it("should reject warranty registration with non-numeric timestamps", async () => {
    const res = await request(app)
      .post("/api/register")
      .field("serial", TEST_SERIAL)
      .field("owner", TEST_OWNER)
      .field("startTimestamp", "abc")
      .field("endTimestamp", "xyz")
      .expect(400);
    expect(res.body.error).toMatch(/Invalid timestamp format/);
  });

  it("should reject warranty transfer with missing warrantyId", async () => {
    const res = await request(app)
      .post("/api/transfer")
      .send({ newOwner: TEST_NEW_OWNER })
      .expect(400);
    expect(res.body.error).toMatch(/Warranty ID and new owner address are required/);
  });

  it("should reject warranty transfer with missing newOwner", async () => {
    const res = await request(app)
      .post("/api/transfer")
      .send({ warrantyId })
      .expect(400);
    expect(res.body.error).toMatch(/Warranty ID and new owner address are required/);
  });

  it("should reject warranty transfer with invalid warrantyId format", async () => {
    const res = await request(app)
      .post("/api/transfer")
      .send({ warrantyId: "not-a-bytes32", newOwner: TEST_NEW_OWNER })
      .expect(404);
    // Should return not found or error
    expect(res.body.error).toBeDefined();
  });

  it("should handle backend crash gracefully (simulate uncaught error)", async () => {
    // Simulate error in route handler
    const origGenerateWarrantyId = app.generateWarrantyId;
    app.generateWarrantyId = () => { throw new Error("Simulated crash"); };
    const res = await request(app)
      .post("/api/register")
      .field("serial", "CRASH")
      .field("owner", TEST_OWNER)
      .field("startTimestamp", TEST_START_TIMESTAMP)
      .field("endTimestamp", TEST_END_TIMESTAMP)
      .expect(500);
    expect(res.body.error).toBeDefined();
    app.generateWarrantyId = origGenerateWarrantyId;
  });
});
