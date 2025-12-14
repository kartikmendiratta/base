import { useState, useEffect } from "react";

interface Props {
  contract: any;
}

interface LeaderboardEntry {
  address: string;
  challengesWon: number;
  totalVotes: number;
  rewardsEarned: string;
}

export function Leaderboard({ contract }: Props) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadLeaderboard();
  }, [contract]);

  const loadLeaderboard = async () => {
    if (!contract) return;
    try {
      setLoading(true);
      const counter = await contract.challengeCounter();
      const entries: { [key: string]: LeaderboardEntry } = {};

      // Process all completed challenges
      for (let i = 1; i <= Number(counter); i++) {
        try {
          const challenge = await contract.challenges(BigInt(i));
          const status = Number(challenge[7]); // Status enum

          if (status === 3) { // Completed
            const winnerIsChallenger = await contract.challengeWinnerIsChallenger(BigInt(i));
            const winner = winnerIsChallenger ? challenge[1] : challenge[2];

            const winnerVotes = await contract.challengeWinnerSideVoteCount(BigInt(i));

            if (!entries[winner]) {
              entries[winner] = {
                address: winner,
                challengesWon: 0,
                totalVotes: 0,
                rewardsEarned: "0"
              };
            }

            entries[winner].challengesWon++;
            entries[winner].totalVotes += Number(winnerVotes);

            // Try to get rewards (this might not work perfectly due to contract limitations)
            try {
              const monthKey = Math.floor(Number(challenge[6]) / (30 * 24 * 60 * 60)); // endTime / month
              const rewards = await contract.getVoterRewards(winner, monthKey);
              entries[winner].rewardsEarned = (parseFloat(entries[winner].rewardsEarned) + parseFloat(rewards.toString()) / 1e18).toFixed(4);
            } catch {
              // Skip if can't get rewards
            }
          }
        } catch {
          // Skip invalid challenges
        }
      }

      // Convert to array and sort by challenges won, then votes
      const sorted = Object.values(entries).sort((a, b) => {
        if (a.challengesWon !== b.challengesWon) {
          return b.challengesWon - a.challengesWon;
        }
        return b.totalVotes - a.totalVotes;
      });

      setLeaderboard(sorted.slice(0, 10)); // Top 10
    } catch (error) {
      console.error("Error loading leaderboard:", error);
    } finally {
      setLoading(false);
    }
  };

  const shortenAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">🏆 Leaderboard</h2>
      {loading ? (
        <p className="text-gray-600">Loading leaderboard...</p>
      ) : leaderboard.length === 0 ? (
        <p className="text-gray-600">No completed challenges yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="pb-3 font-semibold text-gray-600">Rank</th>
                <th className="pb-3 font-semibold text-gray-600">Address</th>
                <th className="pb-3 font-semibold text-gray-600 text-center">Wins</th>
                <th className="pb-3 font-semibold text-gray-600 text-center">Votes</th>
                <th className="pb-3 font-semibold text-gray-600 text-right">Rewards</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((entry, index) => (
                <tr key={entry.address} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                  <td className="py-4 font-bold text-blue-500">#{index + 1}</td>
                  <td className="py-4 font-mono text-sm text-gray-600">{shortenAddress(entry.address)}</td>
                  <td className="py-4 text-center font-medium">{entry.challengesWon}</td>
                  <td className="py-4 text-center font-medium">{entry.totalVotes}</td>
                  <td className="py-4 text-right font-medium text-green-600">{entry.rewardsEarned} ETH</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}