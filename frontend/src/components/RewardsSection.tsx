import { useState, useEffect } from "react";
import { ethers, Contract as EthersContract } from "ethers";

// 1. Rename the interface to avoid conflict with generic 'Contract'
interface PortfolioBattleContract {
  pendingWithdrawals: (account: string) => Promise<bigint>;
  withdraw: () => Promise<ethers.ContractTransactionResponse>;
  determineWinner: (challengeId: bigint) => Promise<ethers.ContractTransactionResponse>;
  claimVoterReward: (challengeId: bigint) => Promise<ethers.ContractTransactionResponse>;
}

interface Props {
  // 2. Accept the generic contract from parent, but we will cast it internally
  contract: EthersContract;
  account: string;
}

export function RewardsSection({ contract, account }: Props) {
  const [pendingWithdrawal, setPendingWithdrawal] = useState("0");
  const [loading, setLoading] = useState(false);

  // 3. Create a typesafe version of the contract for use inside this component
  // This tells TS: "Trust me, this contract has these specific methods"
  const safeContract = contract as unknown as PortfolioBattleContract;

  useEffect(() => {
    loadPendingWithdrawal();
  }, [contract, account]);

  const loadPendingWithdrawal = async () => {
    if (!contract || !account) return;
    try {
      const pending = await safeContract.pendingWithdrawals(account);
      setPendingWithdrawal(ethers.formatEther(pending));
    } catch (error) {
      console.error("Error loading pending withdrawal:", error);
    }
  };

  const handleWithdraw = async () => {
    if (!contract) return;
    try {
      setLoading(true);
      const tx = await safeContract.withdraw();
      await tx.wait();
      alert("Withdrawal successful!");
      await loadPendingWithdrawal();
    } catch (error: unknown) {
      alert(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDetermineWinner = async (challengeId: bigint) => {
    if (!contract) return;
    try {
      setLoading(true);
      const tx = await safeContract.determineWinner(challengeId);
      await tx.wait();
      alert("Winner determined!");
      await loadPendingWithdrawal();
    } catch (error: unknown) {
      alert(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleClaimVoterReward = async (challengeId: bigint) => {
    if (!contract) return;
    try {
      setLoading(true);
      const tx = await safeContract.claimVoterReward(challengeId);
      await tx.wait();
      alert("Reward claimed!");
      await loadPendingWithdrawal();
    } catch (error: unknown) {
      alert(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6 mb-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Rewards & Withdrawals</h2>
      
      <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
        <div className="flex justify-between items-center mb-4">
          <p className="text-lg text-green-800"><strong>Pending Withdrawal:</strong> {pendingWithdrawal} ETH</p>
        </div>
        <button
          onClick={handleWithdraw}
          disabled={loading || pendingWithdrawal === "0.0"}
          className="w-full bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Withdrawing..." : "Withdraw Funds"}
        </button>
      </div>

      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-700 mb-4">Challenge Actions</h3>
        <div className="space-y-4">
          <input
            type="number"
            placeholder="Enter Challenge ID"
            id="challenge-id"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              onClick={() => {
                const input = document.getElementById("challenge-id") as HTMLInputElement;
                if (input && input.value) handleDetermineWinner(BigInt(input.value));
              }}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Determine Winner
            </button>
            <button
              onClick={() => {
                const input = document.getElementById("challenge-id") as HTMLInputElement;
                if (input && input.value) handleClaimVoterReward(BigInt(input.value));
              }}
              disabled={loading}
              className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Claim Voter Reward
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}