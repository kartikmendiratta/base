import { useState } from "react";
import { Contract as EthersContract } from "ethers";



interface Props {
  contract: EthersContract;
  account: string;
  isOwner: boolean;
}

export function OwnerSection({ contract, isOwner }: Props) {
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
    } catch (error: unknown) {
      alert(`Error: ${error instanceof Error ? error.message : 'An unknown error occurred'}`);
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
    } catch (error: unknown) {
      alert(`Error: ${error instanceof Error ? error.message : 'An unknown error occurred'}`);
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
    } catch (error: unknown) {
      alert(`Error: ${error instanceof Error ? error.message : 'An unknown error occurred'}`);
    } finally {
      setLoading(false);
    }
  };

  if (!isOwner) {
    return null;
  }

  return (
    <div className="bg-white rounded-xl shadow-md p-6 mb-6 border-l-4 border-red-500">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Owner Panel</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-700 mb-4">Manage Moderators</h3>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Moderator Address"
              value={moderatorAddress}
              onChange={(e) => setModeratorAddress(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
            />
            <div className="flex gap-3">
              <button 
                onClick={handleAddModerator} 
                disabled={loading || !moderatorAddress} 
                className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add Moderator
              </button>
              <button 
                onClick={handleRemoveModerator} 
                disabled={loading || !moderatorAddress} 
                className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Remove Moderator
              </button>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-700 mb-4">Set Votes Per Month</h3>
          <div className="space-y-4">
            <input
              type="number"
              placeholder="Votes per month"
              value={votesPerMonth}
              onChange={(e) => setVotesPerMonth(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
            />
            <button 
              onClick={handleSetVotesPerMonth} 
              disabled={loading || !votesPerMonth} 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Updating..." : "Update Votes Limit"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

