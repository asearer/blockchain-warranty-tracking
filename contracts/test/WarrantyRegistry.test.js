const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("WarrantyRegistry", function () {
  let warrantyRegistry;
  let owner, addr1, addr2, addr3;
  let warrantyId;
  let startTimestamp, endTimestamp;
  let metadataURI;

  beforeEach(async function () {
    // Get signers
    [owner, addr1, addr2, addr3] = await ethers.getSigners();

    // Deploy the contract
    const WarrantyRegistry = await ethers.getContractFactory("WarrantyRegistry");
    warrantyRegistry = await WarrantyRegistry.deploy();
    await warrantyRegistry.waitForDeployment();

    // Set up test data
    warrantyId = ethers.id("test-warranty-123");
    startTimestamp = Math.floor(Date.now() / 1000);
    endTimestamp = startTimestamp + (365 * 24 * 60 * 60); // 1 year from now
    metadataURI = "ipfs://QmTestHash123";
  });

  describe("Deployment", function () {
    it("Should deploy successfully", async function () {
      expect(await warrantyRegistry.getAddress()).to.be.properAddress;
    });
  });

  describe("Warranty Registration", function () {
    it("Should register a new warranty", async function () {
      await expect(
        warrantyRegistry.registerWarranty(
          warrantyId,
          addr1.address,
          startTimestamp,
          endTimestamp,
          metadataURI
        )
      )
        .to.emit(warrantyRegistry, "WarrantyRegistered")
        .withArgs(warrantyId, addr1.address, startTimestamp, endTimestamp, metadataURI);

      // Check warranty was stored correctly
      const warranty = await warrantyRegistry.getWarranty(warrantyId);
      expect(warranty.owner).to.equal(addr1.address);
      expect(warranty.startTimestamp).to.equal(startTimestamp);
      expect(warranty.endTimestamp).to.equal(endTimestamp);
      expect(warranty.metadataURI).to.equal(metadataURI);
    });

    it("Should not allow registering duplicate warranty", async function () {
      // Register warranty first time
      await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        startTimestamp,
        endTimestamp,
        metadataURI
      );

      // Try to register again
      await expect(
        warrantyRegistry.registerWarranty(
          warrantyId,
          addr2.address,
          startTimestamp,
          endTimestamp,
          metadataURI
        )
      ).to.be.revertedWith("Already registered");
    });

    it("Should allow different warranties with different IDs", async function () {
      const warrantyId2 = ethers.id("test-warranty-456");

      // Register first warranty
      await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        startTimestamp,
        endTimestamp,
        metadataURI
      );

      // Register second warranty
      await warrantyRegistry.registerWarranty(
        warrantyId2,
        addr2.address,
        startTimestamp,
        endTimestamp,
        metadataURI
      );

      // Check both exist
      const warranty1 = await warrantyRegistry.getWarranty(warrantyId);
      const warranty2 = await warrantyRegistry.getWarranty(warrantyId2);

      expect(warranty1.owner).to.equal(addr1.address);
      expect(warranty2.owner).to.equal(addr2.address);
    });

    it("Should handle zero timestamps", async function () {
      await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        0,
        0,
        metadataURI
      );

      const warranty = await warrantyRegistry.getWarranty(warrantyId);
      expect(warranty.startTimestamp).to.equal(0);
      expect(warranty.endTimestamp).to.equal(0);
    });

    it("Should handle empty metadata URI", async function () {
      await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        startTimestamp,
        endTimestamp,
        ""
      );

      const warranty = await warrantyRegistry.getWarranty(warrantyId);
      expect(warranty.metadataURI).to.equal("");
    });
  });

  describe("Warranty Transfer", function () {
    beforeEach(async function () {
      // Register a warranty for testing transfers
      await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        startTimestamp,
        endTimestamp,
        metadataURI
      );
    });

    it("Should transfer warranty to new owner", async function () {
      await expect(
        warrantyRegistry.connect(addr1).transferWarranty(warrantyId, addr2.address)
      )
        .to.emit(warrantyRegistry, "WarrantyTransferred")
        .withArgs(warrantyId, addr1.address, addr2.address);

      const warranty = await warrantyRegistry.getWarranty(warrantyId);
      expect(warranty.owner).to.equal(addr2.address);
    });

    it("Should only allow owner to transfer warranty", async function () {
      await expect(
        warrantyRegistry.connect(addr2).transferWarranty(warrantyId, addr3.address)
      ).to.be.revertedWith("Not owner");

      // Verify ownership hasn't changed
      const warranty = await warrantyRegistry.getWarranty(warrantyId);
      expect(warranty.owner).to.equal(addr1.address);
    });

    it("Should not allow transfer of non-existent warranty", async function () {
      const nonExistentId = ethers.id("non-existent");

      await expect(
        warrantyRegistry.connect(addr1).transferWarranty(nonExistentId, addr2.address)
      ).to.be.revertedWith("Not exist");
    });

    it("Should allow multiple transfers", async function () {
      // First transfer: addr1 -> addr2
      await warrantyRegistry.connect(addr1).transferWarranty(warrantyId, addr2.address);

      // Second transfer: addr2 -> addr3
      await warrantyRegistry.connect(addr2).transferWarranty(warrantyId, addr3.address);

      const warranty = await warrantyRegistry.getWarranty(warrantyId);
      expect(warranty.owner).to.equal(addr3.address);
    });

    it("Should allow owner to transfer to themselves", async function () {
      await expect(
        warrantyRegistry.connect(addr1).transferWarranty(warrantyId, addr1.address)
      )
        .to.emit(warrantyRegistry, "WarrantyTransferred")
        .withArgs(warrantyId, addr1.address, addr1.address);

      const warranty = await warrantyRegistry.getWarranty(warrantyId);
      expect(warranty.owner).to.equal(addr1.address);
    });
  });

  describe("Warranty Viewing", function () {
    it("Should return correct warranty information", async function () {
      await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        startTimestamp,
        endTimestamp,
        metadataURI
      );

      const warranty = await warrantyRegistry.getWarranty(warrantyId);
      expect(warranty.owner).to.equal(addr1.address);
      expect(warranty.startTimestamp).to.equal(startTimestamp);
      expect(warranty.endTimestamp).to.equal(endTimestamp);
      expect(warranty.metadataURI).to.equal(metadataURI);
    });

    it("Should revert when getting non-existent warranty", async function () {
      const nonExistentId = ethers.id("non-existent");

      await expect(
        warrantyRegistry.getWarranty(nonExistentId)
      ).to.be.revertedWith("Not exist");
    });

    it("Should allow reading warranty info by anyone", async function () {
      await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        startTimestamp,
        endTimestamp,
        metadataURI
      );

      // Different addresses should all be able to read
      const warranty1 = await warrantyRegistry.connect(addr2).getWarranty(warrantyId);
      const warranty2 = await warrantyRegistry.connect(addr3).getWarranty(warrantyId);

      expect(warranty1.owner).to.equal(addr1.address);
      expect(warranty2.owner).to.equal(addr1.address);
    });
  });

  describe("Public Mappings", function () {
    it("Should allow direct access to warranties mapping", async function () {
      await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        startTimestamp,
        endTimestamp,
        metadataURI
      );

      const warranty = await warrantyRegistry.warranties(warrantyId);
      expect(warranty.owner).to.equal(addr1.address);
      expect(warranty.startTimestamp).to.equal(startTimestamp);
      expect(warranty.endTimestamp).to.equal(endTimestamp);
      expect(warranty.metadataURI).to.equal(metadataURI);
      expect(warranty.exists).to.be.true;
    });

    it("Should return empty struct for non-existent warranty", async function () {
      const nonExistentId = ethers.id("non-existent");
      const warranty = await warrantyRegistry.warranties(nonExistentId);

      expect(warranty.owner).to.equal(ethers.ZeroAddress);
      expect(warranty.startTimestamp).to.equal(0);
      expect(warranty.endTimestamp).to.equal(0);
      expect(warranty.metadataURI).to.equal("");
      expect(warranty.exists).to.be.false;
    });
  });

  describe("Edge Cases", function () {
    it("Should handle maximum uint256 timestamps", async function () {
      const maxUint = ethers.MaxUint256;

      await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        maxUint,
        maxUint,
        metadataURI
      );

      const warranty = await warrantyRegistry.getWarranty(warrantyId);
      expect(warranty.startTimestamp).to.equal(maxUint);
      expect(warranty.endTimestamp).to.equal(maxUint);
    });

    it("Should handle very long metadata URI", async function () {
      const longMetadataURI = "ipfs://" + "a".repeat(1000);

      await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        startTimestamp,
        endTimestamp,
        longMetadataURI
      );

      const warranty = await warrantyRegistry.getWarranty(warrantyId);
      expect(warranty.metadataURI).to.equal(longMetadataURI);
    });

    it("Should handle zero address as owner", async function () {
      await warrantyRegistry.registerWarranty(
        warrantyId,
        ethers.ZeroAddress,
        startTimestamp,
        endTimestamp,
        metadataURI
      );

      const warranty = await warrantyRegistry.getWarranty(warrantyId);
      expect(warranty.owner).to.equal(ethers.ZeroAddress);
    });
  });

  describe("Gas Usage", function () {
    it("Should have reasonable gas costs for registration", async function () {
      const tx = await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        startTimestamp,
        endTimestamp,
        metadataURI
      );

      const receipt = await tx.wait();
      expect(receipt.gasUsed).to.be.lessThan(100000); // Should be well under 100k gas
    });

    it("Should have reasonable gas costs for transfer", async function () {
      await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        startTimestamp,
        endTimestamp,
        metadataURI
      );

      const tx = await warrantyRegistry.connect(addr1).transferWarranty(warrantyId, addr2.address);
      const receipt = await tx.wait();
      expect(receipt.gasUsed).to.be.lessThan(50000); // Should be well under 50k gas
    });
  });
});
