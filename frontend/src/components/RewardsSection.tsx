import { useState, useEffect } from "react";
import { ethers } from "ethers";

interface Props {
  contract: any;
  account: string;
  onUpdate: () => void;
}

export function RewardsSection({ contract, account, onUpdate }: Props) {
  const [pendingWithdrawal, setPendingWithdrawal] = useState("0");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPendingWithdrawal();
  }, [contract, account]);

  const loadPendingWithdrawal = async () => {
    if (!contract || !account) return;
    try {
      const pending = await contract.pendingWithdrawals(account);
      setPendingWithdrawal(ethers.formatEther(pending));
    } catch (error) {
      console.error("Error loading pending withdrawal:", error);
    }
  };

  const handleWithdraw = async () => {
    if (!contract) return;
    try {
      setLoading(true);
      const tx = await contract.withdraw();
      await tx.wait();
      alert("Withdrawal successful!");
      await loadPendingWithdrawal();
      onUpdate();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDetermineWinner = async (challengeId: bigint) => {
    if (!contract) return;
    try {
      setLoading(true);
      const tx = await contract.determineWinner(challengeId);
      await tx.wait();
      alert("Winner determined!");
      await loadPendingWithdrawal();
      onUpdate();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleClaimVoterReward = async (challengeId: bigint) => {
    if (!contract) return;
    try {
      setLoading(true);
      const tx = await contract.claimVoterReward(challengeId);
      await tx.wait();
      alert("Reward claimed!");
      await loadPendingWithdrawal();
      onUpdate();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>Rewards & Withdrawals</h2>
      
      <div className="withdrawal-section">
        <p><strong>Pending Withdrawal:</strong> {pendingWithdrawal} ETH</p>
        <button
          onClick={handleWithdraw}
          disabled={loading || pendingWithdrawal === "0.0"}
          className="btn"
        >
          {loading ? "Withdrawing..." : "Withdraw"}
        </button>
      </div>

      <div className="rewards-actions">
        <h3>Challenge Actions</h3>
        <input
          type="number"
          placeholder="Challenge ID"
          id="challenge-id"
          className="input"
        />
        <div className="button-group">
          <button
            onClick={() => {
              const id = (document.getElementById("challenge-id") as HTMLInputElement).value;
              if (id) handleDetermineWinner(BigInt(id));
            }}
            disabled={loading}
            className="btn-small"
          >
            Determine Winner
          </button>
          <button
            onClick={() => {
              const id = (document.getElementById("challenge-id") as HTMLInputElement).value;
              if (id) handleClaimVoterReward(BigInt(id));
            }}
            disabled={loading}
            className="btn-small"
          >
            Claim Voter Reward
          </button>
        </div>
      </div>
    </div>
  );
}

