export const CONFIG = {
  CONTRACT_ADDRESS: import.meta.env.VITE_CONTRACT_ADDRESS || "",
  NETWORK_URL: import.meta.env.VITE_NETWORK_URL || "http://127.0.0.1:8545",
  CHAIN_ID: parseInt(import.meta.env.VITE_CHAIN_ID || "31337"),
};

