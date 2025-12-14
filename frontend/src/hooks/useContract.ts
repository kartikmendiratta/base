import { useMemo } from "react";
import { getContract } from "viem";
import { useAccount, usePublicClient, useWalletClient } from "wagmi";
import { CONFIG } from "../config";
import PortfolioBattleArtifact from "../PortfolioBattle.json";

export function useContract() {
  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();
  const { chainId } = useAccount();

  const contract = useMemo(() => {
    if (!publicClient || !CONFIG.CONTRACT_ADDRESS) return null;

    return getContract({
      address: CONFIG.CONTRACT_ADDRESS as `0x${string}`,
      abi: PortfolioBattleArtifact.abi,
      client: {
        public: publicClient,
        wallet: walletClient ?? undefined,
      },
    });
  }, [publicClient, walletClient, chainId]);

  const loading = !contract;
  const error = CONFIG.CONTRACT_ADDRESS ? "" : "Missing contract address";

  return { contract, loading, error };
}

