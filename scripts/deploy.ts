import { network } from "hardhat";

async function main() {
  const { ethers } = await network.connect();
  
  console.log("Deploying PortfolioBattle contract...");
  console.log("Network:", await ethers.provider.getNetwork());
  
  // Get deployer account
  const [deployer, platformWallet] = await ethers.getSigners();
  console.log("Deploying with account:", await deployer.getAddress());
  console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)));
  
  // Deploy contract
  const PortfolioBattle = await ethers.getContractFactory("PortfolioBattle");
  const portfolioBattle = await PortfolioBattle.deploy(await platformWallet.getAddress());
  
  await portfolioBattle.waitForDeployment();
  const address = await portfolioBattle.getAddress();
  
  console.log("\n✅ PortfolioBattle deployed to:", address);
  console.log("Platform Wallet:", await platformWallet.getAddress());
  console.log("\n📋 Contract Address (save this for frontend):");
  console.log(address);
  console.log("\n💡 Add this to your frontend .env file:");
  console.log(`VITE_CONTRACT_ADDRESS=${address}`);
  console.log(`VITE_NETWORK_URL=http://127.0.0.1:8545`);
  
  return { portfolioBattle, address, deployer, platformWallet };
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

