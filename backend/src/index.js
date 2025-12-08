/**
 * Complete Express backend for Blockchain Warranty Tracking
 * Features:
 * - Smart contract integration with ethers.js
 * - File upload handling for receipts
 * - IPFS integration for metadata storage
 * - Comprehensive error handling
 * - CORS middleware
 * - Input validation
 * - Logging
 */

const express = require("express");
const multer = require("multer");
const { ethers } = require("ethers");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = "uploads/";
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname),
    );
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase(),
    );
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Only images and PDFs are allowed"));
    }
  },
});

// Load contract configuration
let contractConfig;
try {
  contractConfig = JSON.parse(
    fs.readFileSync(path.join(__dirname, "contract-config.json"), "utf8"),
  );
  console.log("Contract config loaded:", contractConfig.address);
} catch (error) {
  console.warn("Contract config not found. Using environment variables.");
  contractConfig = {
    address: process.env.CONTRACT_ADDRESS,
    abi: [
      "function registerWarranty(bytes32,address,uint256,uint256,string) external",
      "function transferWarranty(bytes32,address) external",
      "function getWarranty(bytes32) external view returns (address,uint256,uint256,string)",
      "event WarrantyRegistered(bytes32 indexed warrantyId, address indexed owner, uint256 startTimestamp, uint256 endTimestamp, string metadataURI)",
      "event WarrantyTransferred(bytes32 indexed warrantyId, address indexed from, address indexed to)",
    ],
  };
}

// Blockchain configuration
const PROVIDER_URL =
  process.env.PROVIDER_URL ||
  process.env.POLYGON_RPC_URL ||
  "https://polygon-rpc.com/";
const PRIVATE_KEY = process.env.PRIVATE_KEY;
const CONTRACT_ADDRESS = contractConfig.address || process.env.CONTRACT_ADDRESS;

if (!PRIVATE_KEY || !CONTRACT_ADDRESS) {
  console.error(
    "Missing required environment variables: PRIVATE_KEY, CONTRACT_ADDRESS",
  );
  process.exit(1);
}

// Initialize blockchain connection
let provider, wallet, contract;
try {
  provider = new ethers.JsonRpcProvider(PROVIDER_URL);
  wallet = new ethers.Wallet(PRIVATE_KEY, provider);
  contract = new ethers.Contract(CONTRACT_ADDRESS, contractConfig.abi, wallet);
  console.log("Blockchain connection initialized");
  console.log("Contract address:", CONTRACT_ADDRESS);
  console.log("Wallet address:", wallet.address);
} catch (error) {
  console.error("Failed to initialize blockchain connection:", error.message);
  process.exit(1);
}

// Utility functions
function generateWarrantyId(data) {
  const input = JSON.stringify(data) + Date.now() + Math.random();
  return ethers.keccak256(ethers.toUtf8Bytes(input));
}

function validateAddress(address) {
  try {
    return ethers.isAddress(address);
  } catch {
    return false;
  }
}

function validateTimestamp(timestamp) {
  const ts = parseInt(timestamp);
  return !isNaN(ts) && ts >= 0;
}

// Simulate IPFS upload (in production, integrate with actual IPFS)
async function uploadToIPFS(filePath, metadata) {
  try {
    // In production, upload file to IPFS and return hash
    // For now, return a mock hash
    const fileContent = fs.readFileSync(filePath);
    const hash = crypto.createHash("sha256").update(fileContent).digest("hex");
    return `ipfs://Qm${hash.substring(0, 44)}`; // Mock IPFS hash format
  } catch (error) {
    throw new Error(`IPFS upload failed: ${error.message}`);
  }
}

// API Routes

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    contract: CONTRACT_ADDRESS,
    wallet: wallet.address,
  });
});

// Register a new warranty
app.post("/api/register", upload.single("receipt"), async (req, res) => {
  try {
    const {
      serial,
      startTimestamp,
      endTimestamp,
      owner,
      productName,
      manufacturer,
    } = req.body;

    // Input validation
    if (!serial || !owner) {
      return res
        .status(400)
        .json({ error: "Serial number and owner address are required" });
    }

    if (!validateAddress(owner)) {
      return res.status(400).json({ error: "Invalid owner address" });
    }

    if (
      !validateTimestamp(startTimestamp) ||
      !validateTimestamp(endTimestamp)
    ) {
      return res.status(400).json({ error: "Invalid timestamp format" });
    }

    const start = parseInt(startTimestamp);
    const end = parseInt(endTimestamp);

    if (end <= start) {
      return res
        .status(400)
        .json({ error: "End timestamp must be after start timestamp" });
    }

    // Generate warranty ID
    const warrantyData = {
      serial,
      owner,
      startTimestamp,
      endTimestamp,
      productName,
      manufacturer,
    };
    const warrantyId = generateWarrantyId(warrantyData);

    // Handle file upload and metadata
    let metadataURI = "";
    if (req.file) {
      try {
        metadataURI = await uploadToIPFS(req.file.path, warrantyData);
        // Clean up uploaded file after IPFS upload
        fs.unlinkSync(req.file.path);
      } catch (error) {
        console.error("IPFS upload failed:", error.message);
        // Continue with empty metadataURI
      }
    }

    // Create comprehensive metadata
    const metadata = {
      serial,
      productName,
      manufacturer,
      registeredAt: new Date().toISOString(),
      ...warrantyData,
    };

    if (!metadataURI) {
      // If no file or IPFS failed, create metadata URI from JSON
      const metadataHash = crypto
        .createHash("sha256")
        .update(JSON.stringify(metadata))
        .digest("hex");
      metadataURI = `data://metadata_${metadataHash.substring(0, 16)}`;
    }

    // Register warranty on blockchain
    console.log(`Registering warranty ${warrantyId} for owner ${owner}`);
    const tx = await contract.registerWarranty(
      warrantyId,
      owner,
      start,
      end,
      metadataURI,
    );

    console.log("Transaction sent:", tx.hash);
    const receipt = await tx.wait();
    console.log("Transaction confirmed:", receipt.hash);

    res.json({
      success: true,
      warrantyId,
      transactionHash: receipt.hash,
      metadataURI,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString(),
      metadata,
    });
  } catch (error) {
    console.error("Registration error:", error);

    // Clean up uploaded file on error
    if (req.file && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (cleanupError) {
        console.error("Failed to cleanup uploaded file:", cleanupError.message);
      }
    }

    if (error.code === "CALL_EXCEPTION") {
      return res
        .status(400)
        .json({ error: "Smart contract error: " + error.reason });
    }

    if (error.message.includes("Already registered")) {
      return res.status(409).json({ error: "Warranty already registered" });
    }

    res.status(500).json({ error: error.message });
  }
});

// Transfer warranty ownership
app.post("/api/transfer", async (req, res) => {
  try {
    const { warrantyId, newOwner, currentOwnerPrivateKey } = req.body;

    // Input validation
    if (!warrantyId || !newOwner) {
      return res
        .status(400)
        .json({ error: "Warranty ID and new owner address are required" });
    }

    if (!validateAddress(newOwner)) {
      return res.status(400).json({ error: "Invalid new owner address" });
    }

    // Verify warranty exists
    try {
      await contract.getWarranty(warrantyId);
    } catch (error) {
      if (error.message.includes("Not exist")) {
        return res.status(404).json({ error: "Warranty not found" });
      }
      throw error;
    }

    // Use provided private key if available (for current owner)
    let transferContract = contract;
    if (currentOwnerPrivateKey) {
      try {
        const currentOwnerWallet = new ethers.Wallet(
          currentOwnerPrivateKey,
          provider,
        );
        transferContract = new ethers.Contract(
          CONTRACT_ADDRESS,
          contractConfig.abi,
          currentOwnerWallet,
        );
      } catch (error) {
        return res
          .status(400)
          .json({ error: "Invalid current owner private key" });
      }
    }

    console.log(`Transferring warranty ${warrantyId} to ${newOwner}`);
    const tx = await transferContract.transferWarranty(warrantyId, newOwner);

    console.log("Transfer transaction sent:", tx.hash);
    const receipt = await tx.wait();
    console.log("Transfer confirmed:", receipt.hash);

    res.json({
      success: true,
      warrantyId,
      newOwner,
      transactionHash: receipt.hash,
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString(),
    });
  } catch (error) {
    console.error("Transfer error:", error);

    if (error.code === "CALL_EXCEPTION") {
      return res
        .status(400)
        .json({ error: "Smart contract error: " + error.reason });
    }

    if (error.message.includes("Not owner")) {
      return res
        .status(403)
        .json({ error: "Only warranty owner can transfer" });
    }

    res.status(500).json({ error: error.message });
  }
});

// Get warranty information
app.get("/api/warranty/:id", async (req, res) => {
  try {
    const warrantyId = req.params.id;

    if (!warrantyId) {
      return res.status(400).json({ error: "Warranty ID is required" });
    }

    console.log(`Fetching warranty ${warrantyId}`);
    const warranty = await contract.getWarranty(warrantyId);

    const result = {
      warrantyId,
      owner: warranty[0],
      startTimestamp: warranty[1].toString(),
      endTimestamp: warranty[2].toString(),
      metadataURI: warranty[3],
      isActive: Date.now() / 1000 < parseInt(warranty[2].toString()),
      startDate: new Date(
        parseInt(warranty[1].toString()) * 1000,
      ).toISOString(),
      endDate: new Date(parseInt(warranty[2].toString()) * 1000).toISOString(),
    };

    res.json(result);
  } catch (error) {
    console.error("Get warranty error:", error);

    if (error.message.includes("Not exist")) {
      return res.status(404).json({ error: "Warranty not found" });
    }

    res.status(500).json({ error: error.message });
  }
});

// Get warranties by owner
app.get("/api/warranties/owner/:address", async (req, res) => {
  try {
    const ownerAddress = req.params.address;

    if (!validateAddress(ownerAddress)) {
      return res.status(400).json({ error: "Invalid owner address" });
    }

    // Note: This is a simple implementation. In production, you'd want to use
    // event filtering or maintain an off-chain index for better performance
    console.log(`Fetching warranties for owner ${ownerAddress}`);

    // For now, return a placeholder response since we need event filtering
    // In a full implementation, you would:
    // 1. Filter WarrantyRegistered events by owner
    // 2. Track transfers to get current ownership
    // 3. Return all warranties currently owned by this address

    res.json({
      owner: ownerAddress,
      warranties: [],
      message:
        "Event indexing not implemented in this skeleton. Use a subgraph or event logs for production.",
    });
  } catch (error) {
    console.error("Get warranties by owner error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get contract information
app.get("/api/contract-info", async (req, res) => {
  try {
    const network = await provider.getNetwork();
    const balance = await provider.getBalance(wallet.address);

    res.json({
      contractAddress: CONTRACT_ADDRESS,
      network: {
        name: network.name,
        chainId: network.chainId.toString(),
      },
      deployer: wallet.address,
      deployerBalance: ethers.formatEther(balance),
      blockNumber: await provider.getBlockNumber(),
    });
  } catch (error) {
    console.error("Contract info error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error("Unhandled error:", error);

  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ error: "File too large. Maximum size is 10MB." });
    }
    return res.status(400).json({ error: `Upload error: ${error.message}` });
  }

  res.status(500).json({ error: "Internal server error" });
});

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received, shutting down gracefully");
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("SIGINT received, shutting down gracefully");
  process.exit(0);
});

// Start server
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Warranty tracking backend running on port ${PORT}`);
    console.log(`Contract address: ${CONTRACT_ADDRESS}`);
    console.log(`Wallet address: ${wallet.address}`);
    console.log(`Provider: ${PROVIDER_URL}`);
  });
}

module.exports = app;
