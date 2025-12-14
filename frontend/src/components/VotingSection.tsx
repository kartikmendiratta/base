import { useState, useEffect } from "react";

interface Props {
  contract: any;
  account: string;
  isVerifiedVoter: boolean;
}

export function VotingSection({ contract, account, isVerifiedVoter }: Props) {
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
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (!isVerifiedVoter) {
    return (
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Voting</h2>
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
          <p className="text-yellow-700">You need to be verified as a voter by a moderator to vote on challenges.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-md p-6 mb-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Voting</h2>
        <div className="bg-blue-50 px-4 py-2 rounded-lg">
          <p className="text-blue-800 font-medium">Remaining Votes: <span className="font-bold text-xl">{remainingVotes}</span></p>
        </div>
      </div>
      
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-700">Active Challenges You Can Vote On</h3>
        {activeChallenges.length === 0 ? (
          <p className="text-gray-500 italic">No active challenges available to vote on</p>
        ) : (
          activeChallenges.map((ch) => (
            <div key={ch.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-center mb-4">
                <span className="font-bold text-gray-800">Challenge #{ch.id}</span>
                <span className="text-sm text-gray-500">Ends: {new Date(Number(ch.endTime) * 1000).toLocaleDateString()}</span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div className="bg-gray-50 p-3 rounded">
                  <p className="text-sm text-gray-500 mb-1">Challenger</p>
                  <p className="font-mono text-sm">{ch.challenger.slice(0, 6)}...{ch.challenger.slice(-4)}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded">
                  <p className="text-sm text-gray-500 mb-1">Opponent</p>
                  <p className="font-mono text-sm">{ch.opponent.slice(0, 6)}...{ch.opponent.slice(-4)}</p>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => handleVote(BigInt(ch.id), true)}
                  disabled={loading || remainingVotes <= 0}
                  className="flex-1 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Vote Challenger
                </button>
                <button
                  onClick={() => handleVote(BigInt(ch.id), false)}
                  disabled={loading || remainingVotes <= 0}
                  className="flex-1 bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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

