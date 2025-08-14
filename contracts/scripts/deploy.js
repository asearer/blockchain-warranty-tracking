const hre = require("hardhat");

async function main() {
  console.log("Starting deployment...");

  // Get the contract factory
  const WarrantyRegistry = await hre.ethers.getContractFactory("WarrantyRegistry");

  // Deploy the contract
  console.log("Deploying WarrantyRegistry...");
  const warrantyRegistry = await WarrantyRegistry.deploy();

  await warrantyRegistry.waitForDeployment();

  const address = await warrantyRegistry.getAddress();
  console.log("WarrantyRegistry deployed to:", address);

  // Save deployment info
  const deploymentInfo = {
    network: hre.network.name,
    contractAddress: address,
    deploymentTime: new Date().toISOString(),
    deployer: (await hre.ethers.getSigners())[0].address
  };

  console.log("Deployment Info:", deploymentInfo);

  // Verify contract on block explorer if not localhost
  if (hre.network.name !== "localhost" && hre.network.name !== "hardhat") {
    console.log("Waiting for block confirmations...");
    await warrantyRegistry.deploymentTransaction().wait(6);

    console.log("Verifying contract...");
    try {
      await hre.run("verify:verify", {
        address: address,
        constructorArguments: [],
      });
      console.log("Contract verified successfully");
    } catch (error) {
      console.log("Verification failed:", error.message);
    }
  }

  // Save contract ABI and address for frontend/backend
  const fs = require("fs");
  const path = require("path");

  const contractArtifact = await hre.artifacts.readArtifact("WarrantyRegistry");

  const deploymentData = {
    address: address,
    abi: contractArtifact.abi,
    network: hre.network.name,
    deployedAt: new Date().toISOString()
  };

  // Save to backend
  const backendDir = path.join(__dirname, "../../backend/src");
  if (!fs.existsSync(backendDir)) {
    fs.mkdirSync(backendDir, { recursive: true });
  }
  fs.writeFileSync(
    path.join(backendDir, "contract-config.json"),
    JSON.stringify(deploymentData, null, 2)
  );

  // Save to frontend
  const frontendDir = path.join(__dirname, "../../frontend/src");
  if (!fs.existsSync(frontendDir)) {
    fs.mkdirSync(frontendDir, { recursive: true });
  }
  fs.writeFileSync(
    path.join(frontendDir, "contract-config.json"),
    JSON.stringify(deploymentData, null, 2)
  );

  console.log("Contract configuration saved to backend and frontend");
  console.log("Deployment completed successfully!");
}

// Execute the deployment
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Deployment failed:", error);
    process.exit(1);
  });
