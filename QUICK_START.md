# 🚀 Quick Start Guide

## Step 1: Start Hardhat Local Node

Open Terminal 1:
```bash
npm run node
# or
npx hardhat node
```

This starts a local blockchain with 20 test accounts. **Keep this terminal running!**

## Step 2: Deploy Contract

Open Terminal 2:
```bash
npm run deploy:local
# or
npx hardhat run scripts/deploy.ts --network localhost
```

**Copy the contract address from the output!** It will look like:
```
✅ PortfolioBattle deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3
```

## Step 3: Configure Frontend

1. Go to frontend directory:
```bash
cd frontend
```

2. Create `.env` file:
```bash
cp .env.example .env
```

3. Edit `.env` and paste your contract address:
```env
VITE_CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
VITE_NETWORK_URL=http://127.0.0.1:8545
VITE_CHAIN_ID=31337
```

## Step 4: Start Frontend

Still in `frontend` directory:
```bash
npm run dev
```

Frontend opens at `http://localhost:5173`

## Step 5: Connect MetaMask

1. **Add Hardhat Network to MetaMask:**
   - Open MetaMask
   - Click network dropdown → "Add Network" → "Add a network manually"
   - Fill in:
     - **Network Name:** Hardhat Local
     - **RPC URL:** http://127.0.0.1:8545
     - **Chain ID:** 31337
     - **Currency Symbol:** ETH
   - Click "Save"

2. **Import Test Account:**
   - In Terminal 1 (where `hardhat node` is running), you'll see private keys
   - Copy one of the private keys (starts with `0x`)
   - In MetaMask: Click account icon → "Import Account" → Paste private key

3. **Connect in Frontend:**
   - Click "Connect Wallet" button
   - Approve connection in MetaMask

## ✅ You're Ready!

Now you can:
- Create portfolios
- Create challenges
- Interact with the contract

## Troubleshooting

**"Contract not found" error?**
- Make sure you deployed to `localhost` network
- Check `.env` file has correct address

**Can't connect wallet?**
- Make sure MetaMask is on "Hardhat Local" network
- Check Chain ID is 31337

**Transaction fails?**
- Test accounts have plenty of ETH, but check your balance
- Make sure contract address in `.env` matches deployed address

## Commands Summary

```bash
# Terminal 1: Start node
npm run node

# Terminal 2: Deploy
npm run deploy:local

# Terminal 3: Frontend
cd frontend
npm run dev
```

