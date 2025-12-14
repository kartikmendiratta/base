import { useState, useEffect } from "react";
import { ethers } from "ethers";

interface Challenge {
  id: number;
  challenger: string;
  opponent: string;
  entryFee: bigint;
  duration: bigint;
  startTime: bigint;
  endTime: bigint;
  status: number;
  accepted: boolean;
  challengerVotes: bigint;
  opponentVotes: bigint;
}

interface Props {
  contract: ethers.Contract | null;
  account: string;
}

export function ChallengeSection({ contract, account }: Props) {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [opponentAddress, setOpponentAddress] = useState("");
  const [challengeDuration, setChallengeDuration] = useState("3600");
  const [entryFee, setEntryFee] = useState("0.1");

  useEffect(() => {
    loadChallenges();
  }, [contract]);

  const loadChallenges = async () => {
    if (!contract) return;
    try {
      const counter = await contract.challengeCounter();
      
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
        } catch {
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
    } catch (error: unknown) {
      alert(`Error: ${error instanceof Error ? error.message : 'An error occurred'}`);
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
    } catch (error: unknown) {
      alert(`Error: ${error instanceof Error ? error.message : 'An error occurred'}`);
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
    } catch (error: unknown) {
      alert(`Error: ${error instanceof Error ? error.message : 'An error occurred'}`);
    } finally {
      setLoading(false);
    }
  };

  const getStatusText = (status: number) => {
    const statuses = ["Pending", "Active", "Completed", "Cancelled"];
    return statuses[status] || "Unknown";
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6 mb-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Challenges</h2>
      
      <div className="bg-gray-50 rounded-lg p-6 mb-8 border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-700 mb-4">Create New Challenge</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <input
            type="text"
            placeholder="Opponent Address"
            value={opponentAddress}
            onChange={(e) => setOpponentAddress(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
          />
          <input
            type="number"
            placeholder="Duration (seconds)"
            value={challengeDuration}
            onChange={(e) => setChallengeDuration(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
          />
          <input
            type="text"
            placeholder="Entry Fee (ETH)"
            value={entryFee}
            onChange={(e) => setEntryFee(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
          />
        </div>
        <button 
          onClick={handleCreate} 
          disabled={creating || !opponentAddress} 
          className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {creating ? "Creating..." : "Create Challenge"}
        </button>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-700">All Challenges ({challenges.length})</h3>
        {challenges.length === 0 ? (
          <p className="text-gray-500 italic">No challenges yet</p>
        ) : (
          challenges.map((ch) => (
            <div key={ch.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <span className="font-bold text-gray-800">Challenge #{ch.id}</span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  ch.status === 0 ? 'bg-yellow-100 text-yellow-800' :
                  ch.status === 1 ? 'bg-green-100 text-green-800' :
                  ch.status === 2 ? 'bg-blue-100 text-blue-800' :
                  'bg-red-100 text-red-800'
                }`}>{getStatusText(ch.status)}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4 text-sm text-gray-600">
                <p><strong className="text-gray-700">Challenger:</strong> {ch.challenger.slice(0, 6)}...{ch.challenger.slice(-4)}</p>
                <p><strong className="text-gray-700">Opponent:</strong> {ch.opponent.slice(0, 6)}...{ch.opponent.slice(-4)}</p>
                <p><strong className="text-gray-700">Entry Fee:</strong> {ethers.formatEther(ch.entryFee)} ETH</p>
              </div>
              
              <div className="flex gap-2">
                {ch.status === 0 && ch.opponent.toLowerCase() === account.toLowerCase() && (
                  <button
                    onClick={() => handleAccept(BigInt(ch.id), ch.entryFee)}
                    disabled={loading}
                    className="bg-green-500 hover:bg-green-600 text-white px-4 py-1.5 rounded text-sm font-medium transition-colors disabled:opacity-50"
                  >
                    Accept Challenge
                  </button>
                )}
                {ch.status === 0 && ch.challenger.toLowerCase() === account.toLowerCase() && (
                  <button
                    onClick={() => handleCancel(BigInt(ch.id))}
                    disabled={loading}
                    className="bg-red-500 hover:bg-red-600 text-white px-4 py-1.5 rounded text-sm font-medium transition-colors disabled:opacity-50"
                  >
                    Cancel Challenge
                  </button>
                )}
              </div>
              {ch.status === 1 && (
                <div className="mt-4 bg-gray-50 p-3 rounded text-sm">
                  <p className="font-medium text-gray-700">Current Votes:</p>
                  <div className="flex justify-between mt-1">
                    <span className="text-blue-600">Challenger: {Number(ch.challengerVotes)}</span>
                    <span className="text-purple-600">Opponent: {Number(ch.opponentVotes)}</span>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

