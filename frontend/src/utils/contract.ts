import { ethers } from "ethers";
import { CONFIG } from "../config";
import PortfolioBattleArtifact from "../PortfolioBattle.json";

export async function getContract() {
  if (!window.ethereum) {
    throw new Error("Please install MetaMask or use a Web3 wallet");
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  
  // Check if connected to correct network
  const network = await provider.getNetwork();
  if (Number(network.chainId) !== CONFIG.CHAIN_ID) {
    // Try to switch network
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: `0x${CONFIG.CHAIN_ID.toString(16)}` }],
      });
    } catch (switchError: any) {
      // If network doesn't exist, add it
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: `0x${CONFIG.CHAIN_ID.toString(16)}`,
              chainName: "Hardhat Local",
              nativeCurrency: {
                name: "ETH",
                symbol: "ETH",
                decimals: 18,
              },
              rpcUrls: [CONFIG.NETWORK_URL],
            },
          ],
        });
      } else {
        throw switchError;
      }
    }
  }

  const contract = new ethers.Contract(
    CONFIG.CONTRACT_ADDRESS,
    PortfolioBattleArtifact.abi,
    signer
  );

  return { contract, provider, signer };
}

export async function connectWallet() {
  if (!window.ethereum) {
    throw new Error("Please install MetaMask");
  }

  const accounts = await window.ethereum.request({
    method: "eth_requestAccounts",
  });

  return accounts[0];
}

declare global {
  interface Window {
    ethereum?: any;
  }
}

