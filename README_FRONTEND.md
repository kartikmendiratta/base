# Portfolio Battle Frontend Setup

## Quick Start Guide

### 1. Start Hardhat Local Node

In one terminal, run:
```bash
npx hardhat node
```

This will start a local blockchain on `http://127.0.0.1:8545` with 20 test accounts.

### 2. Deploy Contract to Local Node

In another terminal, run:
```bash
npx hardhat run scripts/deploy.ts --network localhost
```

This will:
- Deploy the PortfolioBattle contract
- Print the contract address
- Show you the environment variables to use

**Copy the contract address!**

### 3. Configure Frontend

1. Copy `.env.example` to `.env`:
```bash
cd frontend
cp .env.example .env
```

2. Edit `.env` and add the contract address:
```
VITE_CONTRACT_ADDRESS=<paste-contract-address-here>
VITE_NETWORK_URL=http://127.0.0.1:8545
VITE_CHAIN_ID=31337
```

### 4. Start Frontend

```bash
cd frontend
npm run dev
```

The frontend will open at `http://localhost:5173`

### 5. Connect MetaMask

1. Open MetaMask
2. Go to Settings → Networks → Add Network
3. Add:
   - Network Name: Hardhat Local
   - RPC URL: http://127.0.0.1:8545
   - Chain ID: 31337
   - Currency Symbol: ETH

4. Import a test account from Hardhat node (private keys are shown in the terminal)

5. Connect your wallet in the frontend

## Features

- ✅ Connect MetaMask wallet
- ✅ Create Portfolio
- ✅ Create Challenge
- ✅ View contract interactions

## Development

The frontend uses:
- React + TypeScript
- Vite (fast build tool)
- Ethers.js v6
- Contract ABI from Hardhat artifacts

## Troubleshooting

**Contract not found?**
- Make sure you deployed to localhost network
- Check `.env` file has correct contract address

**Can't connect wallet?**
- Make sure MetaMask is installed
- Check you're on the correct network (Chain ID 31337)

**Transaction fails?**
- Make sure you have ETH in your account (Hardhat node gives test accounts plenty)
- Check the contract address is correct

