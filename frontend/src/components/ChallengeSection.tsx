import { useState, useEffect } from "react";
import { ethers } from "ethers";

interface Props {
  contract: any;
  account: string;
  onUpdate: () => void;
}

export function ChallengeSection({ contract, account, onUpdate }: Props) {
  const [challenges, setChallenges] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [opponentAddress, setOpponentAddress] = useState("");
  const [challengeDuration, setChallengeDuration] = useState("3600");
  const [entryFee, setEntryFee] = useState("0.1");
  const [challengeCounter, setChallengeCounter] = useState(0);

  useEffect(() => {
    loadChallenges();
  }, [contract]);

  const loadChallenges = async () => {
    if (!contract) return;
    try {
      const counter = await contract.challengeCounter();
      setChallengeCounter(Number(counter));
      
      const allChallenges = [];
      for (let i = 1; i <= Number(counter); i++) {
        try {
          const ch = await contract.challenges(BigInt(i));
          allChallenges.push({
            id: i,
            challenger: ch[1],
            opponent: ch[2],
            entryFee: ch[3],
            duration: ch[4],
            startTime: ch[5],
            endTime: ch[6],
            status: Number(ch[7]),
            accepted: ch[8],
            challengerVotes: ch[12],
            opponentVotes: ch[13],
          });
        } catch (e) {
          // Challenge might not exist
        }
      }
      setChallenges(allChallenges);
    } catch (error) {
      console.error("Error loading challenges:", error);
    }
  };

  const handleCreate = async () => {
    if (!contract || !opponentAddress) {
      alert("Please enter opponent address");
      return;
    }
    try {
      setCreating(true);
      const tx = await contract.createChallenge(opponentAddress, BigInt(challengeDuration), {
        value: ethers.parseEther(entryFee),
      });
      await tx.wait();
      alert("Challenge created successfully!");
      setOpponentAddress("");
      setEntryFee("0.1");
      await loadChallenges();
      onUpdate();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setCreating(false);
    }
  };

  const handleAccept = async (challengeId: bigint, entryFee: bigint) => {
    if (!contract) return;
    try {
      setLoading(true);
      const tx = await contract.acceptChallenge(challengeId, { value: entryFee });
      await tx.wait();
      alert("Challenge accepted!");
      await loadChallenges();
      onUpdate();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (challengeId: bigint) => {
    if (!contract) return;
    if (!confirm("Are you sure you want to cancel this challenge?")) return;
    try {
      setLoading(true);
      const tx = await contract.cancelChallenge(challengeId);
      await tx.wait();
      alert("Challenge cancelled!");
      await loadChallenges();
      onUpdate();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const getStatusText = (status: number) => {
    const statuses = ["Pending", "Active", "Completed", "Cancelled"];
    return statuses[status] || "Unknown";
  };

  return (
    <div className="card">
      <h2>Challenges</h2>
      
      <div className="create-challenge">
        <h3>Create New Challenge</h3>
        <input
          type="text"
          placeholder="Opponent Address"
          value={opponentAddress}
          onChange={(e) => setOpponentAddress(e.target.value)}
          className="input"
        />
        <input
          type="number"
          placeholder="Duration (seconds)"
          value={challengeDuration}
          onChange={(e) => setChallengeDuration(e.target.value)}
          className="input"
        />
        <input
          type="text"
          placeholder="Entry Fee (ETH)"
          value={entryFee}
          onChange={(e) => setEntryFee(e.target.value)}
          className="input"
        />
        <button onClick={handleCreate} disabled={creating || !opponentAddress} className="btn">
          {creating ? "Creating..." : "Create Challenge"}
        </button>
      </div>

      <div className="challenges-list">
        <h3>All Challenges ({challenges.length})</h3>
        {challenges.length === 0 ? (
          <p>No challenges yet</p>
        ) : (
          challenges.map((ch) => (
            <div key={ch.id} className="challenge-item">
              <div className="challenge-header">
                <span>Challenge #{ch.id}</span>
                <span className={`status status-${ch.status}`}>{getStatusText(ch.status)}</span>
              </div>
              <p><strong>Challenger:</strong> {ch.challenger.slice(0, 6)}...{ch.challenger.slice(-4)}</p>
              <p><strong>Opponent:</strong> {ch.opponent.slice(0, 6)}...{ch.opponent.slice(-4)}</p>
              <p><strong>Entry Fee:</strong> {ethers.formatEther(ch.entryFee)} ETH</p>
              {ch.status === 0 && ch.opponent.toLowerCase() === account.toLowerCase() && (
                <button
                  onClick={() => handleAccept(BigInt(ch.id), ch.entryFee)}
                  disabled={loading}
                  className="btn-small"
                >
                  Accept Challenge
                </button>
              )}
              {ch.status === 0 && ch.challenger.toLowerCase() === account.toLowerCase() && (
                <button
                  onClick={() => handleCancel(BigInt(ch.id))}
                  disabled={loading}
                  className="btn-small btn-danger"
                >
                  Cancel Challenge
                </button>
              )}
              {ch.status === 1 && (
                <p><strong>Votes:</strong> Challenger {Number(ch.challengerVotes)} - {Number(ch.opponentVotes)} Opponent</p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

