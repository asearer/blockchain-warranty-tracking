/**
 * Integration tests: Backend API <-> Smart Contract
 *
 * This test suite spins up a local Hardhat node, deploys the WarrantyRegistry contract,
 * starts the backend API, and tests the full lifecycle:
 *   - Warranty registration via API (writes to contract)
 *   - Warranty retrieval via API (reads from contract)
 *   - Warranty transfer via API (writes to contract)
 *   - Ownership verification after transfer
 *
 * Requirements:
 * - Hardhat node running on localhost:8545
 * - Backend API running on localhost:3000
 * - WarrantyRegistry contract deployed and backend configured with its address
 *
 * These tests use real contract calls and simulate real user flows.
 */

const request = require("supertest");
const { ethers } = require("hardhat");
const path = require("path");
const fs = require("fs");
const child_process = require("child_process");

const BACKEND_PORT = 3000;
const API_BASE = `http://localhost:${BACKEND_PORT}/api`;

let backendProcess;
let contractAddress;
let deployer, user1, user2;
let warrantyId;
let startTimestamp, endTimestamp;

beforeAll(async () => {
  // 1. Start Hardhat node (if not already running)
  let nodeRunning = false;
  try {
    await ethers.provider.getBlockNumber();
    nodeRunning = true;
  } catch {
    // Not running, start it
    const node = child_process.spawn("npx", ["hardhat", "node"], {
      cwd: path.resolve(__dirname, "../../"),
      detached: true,
      stdio: "ignore",
    });
    node.unref();
    // Wait for node to start
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }

  // 2. Deploy WarrantyRegistry contract
  [deployer, user1, user2] = await ethers.getSigners();
  const WarrantyRegistry = await ethers.getContractFactory("WarrantyRegistry");
  const warrantyRegistry = await WarrantyRegistry.deploy();
  await warrantyRegistry.waitForDeployment();
  contractAddress = await warrantyRegistry.getAddress();

  // 3. Write contract config for backend
  const contractConfig = {
    address: contractAddress,
    abi: WarrantyRegistry.interface.formatJson(),
    network: "localhost",
    deployedAt: new Date().toISOString(),
  };
  const backendConfigPath = path.resolve(
    __dirname,
    "../../../backend/src/contract-config.json"
  );
  fs.writeFileSync(backendConfigPath, JSON.stringify(contractConfig, null, 2));

  // 4. Start backend API
  backendProcess = child_process.spawn("node", ["src/index.js"], {
    cwd: path.resolve(__dirname, "../../../backend"),
    env: {
      ...process.env,
      PORT: BACKEND_PORT,
      PROVIDER_URL: "http://localhost:8545",
      CONTRACT_ADDRESS: contractAddress,
      PRIVATE_KEY: deployer.privateKey,
    },
    stdio: "ignore",
    detached: true,
  });
  backendProcess.unref();
  // Wait for backend to start
  await new Promise((resolve) => setTimeout(resolve, 4000));
}, 60000);

afterAll(() => {
  if (backendProcess && backendProcess.pid) {
    try {
      process.kill(-backendProcess.pid, "SIGTERM");
    } catch {}
  }
  // Optionally: kill hardhat node if started here
});

describe("Backend <-> Contract Integration", () => {
  test("Health check returns contract and wallet info", async () => {
    const res = await request(API_BASE).get("/health").expect(200);
    expect(res.body.status).toBe("healthy");
    expect(res.body.contract.toLowerCase()).toBe(contractAddress.toLowerCase());
    expect(res.body.wallet).toBeDefined();
  });

  test("Register warranty via API and verify on contract", async () => {
    startTimestamp = Math.floor(Date.now() / 1000);
    endTimestamp = startTimestamp + 365 * 24 * 60 * 60;
    const serial = "INTEGRATION123";
    const productName = "Integration Test Laptop";
    const manufacturer = "TestBrand";

    // Register warranty
    const res = await request(API_BASE)
      .post("/register")
      .field("serial", serial)
      .field("owner", user1.address)
      .field("startTimestamp", startTimestamp)
      .field("endTimestamp", endTimestamp)
      .field("productName", productName)
      .field("manufacturer", manufacturer)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.warrantyId).toMatch(/^0x[a-fA-F0-9]{64}$/);
    expect(res.body.transactionHash).toMatch(/^0x[a-fA-F0-9]{64}$/);
    expect(res.body.metadataURI).toBeDefined();
    expect(res.body.metadata.serial).toBe(serial);

    warrantyId = res.body.warrantyId;

    // Verify on contract directly
    const WarrantyRegistry = await ethers.getContractFactory("WarrantyRegistry");
    const contract = WarrantyRegistry.attach(contractAddress);
    const warranty = await contract.getWarranty(warrantyId);

    expect(warranty.owner.toLowerCase()).toBe(user1.address.toLowerCase());
    expect(warranty.startTimestamp).toEqual(startTimestamp);
    expect(warranty.endTimestamp).toEqual(endTimestamp);
    expect(warranty.metadataURI).toBe(res.body.metadataURI);
  });

  test("Retrieve warranty info via API", async () => {
    const res = await request(API_BASE)
      .get(`/warranty/${warrantyId}`)
      .expect(200);

    expect(res.body.warrantyId).toBe(warrantyId);
    expect(res.body.owner.toLowerCase()).toBe(user1.address.toLowerCase());
    expect(Number(res.body.startTimestamp)).toBe(startTimestamp);
    expect(Number(res.body.endTimestamp)).toBe(endTimestamp);
    expect(res.body.isActive).toBe(true);
    expect(res.body.metadataURI).toBeDefined();
  });

  test("Transfer warranty via API and verify new owner", async () => {
    // Transfer warranty from user1 to user2
    // For this test, we need user1's private key (simulate real transfer)
    // We'll use deployer for simplicity, as backend is using deployer key
    const res = await request(API_BASE)
      .post("/transfer")
      .send({
        warrantyId,
        newOwner: user2.address,
        currentOwnerPrivateKey: deployer.privateKey,
      })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.warrantyId).toBe(warrantyId);
    expect(res.body.newOwner.toLowerCase()).toBe(user2.address.toLowerCase());
    expect(res.body.transactionHash).toMatch(/^0x[a-fA-F0-9]{64}$/);

    // Verify new owner on contract
    const WarrantyRegistry = await ethers.getContractFactory("WarrantyRegistry");
    const contract = WarrantyRegistry.attach(contractAddress);
    const warranty = await contract.getWarranty(warrantyId);

    expect(warranty.owner.toLowerCase()).toBe(user2.address.toLowerCase());
  });

  test("Reject duplicate warranty registration", async () => {
    const res = await request(API_BASE)
      .post("/register")
      .field("serial", "INTEGRATION123")
      .field("owner", user1.address)
      .field("startTimestamp", startTimestamp)
      .field("endTimestamp", endTimestamp)
      .field("productName", "Duplicate Product")
      .field("manufacturer", "TestBrand")
      .expect(409);

    expect(res.body.error).toMatch(/already registered/i);
  });

  test("Return 404 for non-existent warranty", async () => {
    const fakeId = "0x" + "0".repeat(64);
    await request(API_BASE).get(`/warranty/${fakeId}`).expect(404);
  });

  test("Reject transfer by non-owner", async () => {
    // Try to transfer with wrong private key (user1, but owner is user2)
    const res = await request(API_BASE)
      .post("/transfer")
      .send({
        warrantyId,
        newOwner: user1.address,
        currentOwnerPrivateKey: user1.privateKey,
      })
      .expect(403);

    expect(res.body.error).toMatch(/only warranty owner/i);
  });
});
