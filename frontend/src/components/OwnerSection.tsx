import { useState } from "react";

interface Props {
  contract: any;
  account: string;
  isOwner: boolean;
  onUpdate: () => void;
}

export function OwnerSection({ contract, account, isOwner, onUpdate }: Props) {
  const [moderatorAddress, setModeratorAddress] = useState("");
  const [votesPerMonth, setVotesPerMonth] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAddModerator = async () => {
    if (!contract || !moderatorAddress) {
      alert("Please enter moderator address");
      return;
    }
    try {
      setLoading(true);
      const tx = await contract.addModerator(moderatorAddress);
      await tx.wait();
      alert("Moderator added!");
      setModeratorAddress("");
      onUpdate();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveModerator = async () => {
    if (!contract || !moderatorAddress) {
      alert("Please enter moderator address");
      return;
    }
    try {
      setLoading(true);
      const tx = await contract.removeModerator(moderatorAddress);
      await tx.wait();
      alert("Moderator removed!");
      setModeratorAddress("");
      onUpdate();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSetVotesPerMonth = async () => {
    if (!contract || !votesPerMonth) {
      alert("Please enter votes per month");
      return;
    }
    try {
      setLoading(true);
      const tx = await contract.setVotesPerMonth(BigInt(votesPerMonth));
      await tx.wait();
      alert("Votes per month updated!");
      setVotesPerMonth("");
      onUpdate();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (!isOwner) {
    return null;
  }

  return (
    <div className="card">
      <h2>Owner Panel</h2>
      
      <div className="owner-section">
        <h3>Manage Moderators</h3>
        <input
          type="text"
          placeholder="Moderator Address"
          value={moderatorAddress}
          onChange={(e) => setModeratorAddress(e.target.value)}
          className="input"
        />
        <div className="button-group">
          <button onClick={handleAddModerator} disabled={loading || !moderatorAddress} className="btn-small btn-success">
            Add Moderator
          </button>
          <button onClick={handleRemoveModerator} disabled={loading || !moderatorAddress} className="btn-small btn-danger">
            Remove Moderator
          </button>
        </div>
      </div>

      <div className="owner-section">
        <h3>Set Votes Per Month</h3>
        <input
          type="number"
          placeholder="Votes per month"
          value={votesPerMonth}
          onChange={(e) => setVotesPerMonth(e.target.value)}
          className="input"
        />
        <button onClick={handleSetVotesPerMonth} disabled={loading || !votesPerMonth} className="btn">
          {loading ? "Updating..." : "Update Votes Limit"}
        </button>
      </div>
    </div>
  );
}

