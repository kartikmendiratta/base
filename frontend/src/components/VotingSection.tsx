import { useState, useEffect } from "react";

interface Props {
  contract: any;
  account: string;
  isVerifiedVoter: boolean;
  onUpdate: () => void;
}

export function VotingSection({ contract, account, isVerifiedVoter, onUpdate }: Props) {
  const [activeChallenges, setActiveChallenges] = useState<any[]>([]);
  const [remainingVotes, setRemainingVotes] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (contract && isVerifiedVoter) {
      loadActiveChallenges();
      loadRemainingVotes();
    }
  }, [contract, isVerifiedVoter]);

  const loadActiveChallenges = async () => {
    if (!contract) return;
    try {
      const counter = await contract.challengeCounter();
      const active = [];
      
      for (let i = 1; i <= Number(counter); i++) {
        try {
          const ch = await contract.challenges(BigInt(i));
          const status = Number(ch[7]);
          const hasVoted = await contract.hasVoted(BigInt(i), account);
          
          if (status === 1 && !hasVoted) { // Active and not voted
            active.push({
              id: i,
              challenger: ch[1],
              opponent: ch[2],
              endTime: ch[6],
            });
          }
        } catch (e) {
          // Skip
        }
      }
      setActiveChallenges(active);
    } catch (error) {
      console.error("Error loading challenges:", error);
    }
  };

  const loadRemainingVotes = async () => {
    if (!contract || !account) return;
    try {
      const remaining = await contract.getRemainingVotes(account);
      setRemainingVotes(Number(remaining));
    } catch (error) {
      console.error("Error loading remaining votes:", error);
    }
  };

  const handleVote = async (challengeId: bigint, voteForChallenger: boolean) => {
    if (!contract) return;
    try {
      setLoading(true);
      const tx = await contract.vote(challengeId, voteForChallenger);
      await tx.wait();
      alert("Vote cast successfully!");
      await loadActiveChallenges();
      await loadRemainingVotes();
      onUpdate();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (!isVerifiedVoter) {
    return (
      <div className="card">
        <h2>Voting</h2>
        <p>You need to be verified as a voter by a moderator to vote on challenges.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>Voting</h2>
      <p><strong>Remaining Votes This Month:</strong> {remainingVotes}</p>
      
      <div className="voting-list">
        <h3>Active Challenges You Can Vote On</h3>
        {activeChallenges.length === 0 ? (
          <p>No active challenges available to vote on</p>
        ) : (
          activeChallenges.map((ch) => (
            <div key={ch.id} className="vote-item">
              <p>Challenge #{ch.id}</p>
              <p>Challenger: {ch.challenger.slice(0, 6)}...{ch.challenger.slice(-4)}</p>
              <p>Opponent: {ch.opponent.slice(0, 6)}...{ch.opponent.slice(-4)}</p>
              <div className="vote-buttons">
                <button
                  onClick={() => handleVote(BigInt(ch.id), true)}
                  disabled={loading}
                  className="btn-small btn-success"
                >
                  Vote Challenger
                </button>
                <button
                  onClick={() => handleVote(BigInt(ch.id), false)}
                  disabled={loading}
                  className="btn-small btn-danger"
                >
                  Vote Opponent
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

