import { useState, useEffect } from "react";

interface Props {
  contract: any;
  account: string;
  isModerator: boolean;
  onUpdate: () => void;
}

export function ModeratorSection({ contract, account, isModerator, onUpdate }: Props) {
  const [pendingPortfolios, setPendingPortfolios] = useState<any[]>([]);
  const [voterAddress, setVoterAddress] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (contract && isModerator) {
      loadPendingPortfolios();
    }
  }, [contract, isModerator]);

  const loadPendingPortfolios = async () => {
    if (!contract) return;
    // In a real app, you'd fetch all portfolios and filter
    // For now, we'll just show the interface
    setPendingPortfolios([]);
  };

  const handleApprovePortfolio = async (userAddress: string) => {
    if (!contract) return;
    try {
      setLoading(true);
      const tx = await contract.approvePortfolio(userAddress);
      await tx.wait();
      alert("Portfolio approved!");
      await loadPendingPortfolios();
      onUpdate();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyVoter = async () => {
    if (!contract || !voterAddress) {
      alert("Please enter voter address");
      return;
    }
    try {
      setLoading(true);
      const tx = await contract.verifyVoter(voterAddress);
      await tx.wait();
      alert("Voter verified!");
      setVoterAddress("");
      onUpdate();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (!isModerator) {
    return null;
  }

  return (
    <div className="card">
      <h2>Moderator Panel</h2>
      
      <div className="moderator-section">
        <h3>Verify Voter</h3>
        <input
          type="text"
          placeholder="Voter Address"
          value={voterAddress}
          onChange={(e) => setVoterAddress(e.target.value)}
          className="input"
        />
        <button onClick={handleVerifyVoter} disabled={loading || !voterAddress} className="btn">
          {loading ? "Verifying..." : "Verify Voter"}
        </button>
      </div>

      <div className="moderator-section">
        <h3>Approve Portfolio</h3>
        <p>Enter user address to approve their portfolio:</p>
        <input
          type="text"
          placeholder="User Address"
          className="input"
          id="approve-address"
        />
        <button
          onClick={() => {
            const address = (document.getElementById("approve-address") as HTMLInputElement).value;
            if (address) handleApprovePortfolio(address);
          }}
          disabled={loading}
          className="btn"
        >
          {loading ? "Approving..." : "Approve Portfolio"}
        </button>
      </div>
    </div>
  );
}

