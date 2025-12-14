import { useState } from "react";
import { Contract } from "ethers";

interface Props {
  contract: Contract;
  account: string;
  isModerator: boolean;
}

export function ModeratorSection({ contract, isModerator }: Props) {
  const [voterAddress, setVoterAddress] = useState("");
  const [loading, setLoading] = useState(false);

  const handleApprovePortfolio = async (userAddress: string) => {
    if (!contract) return;
    try {
      setLoading(true);
      const tx = await contract.approvePortfolio(userAddress);
      await tx.wait();
      alert("Portfolio approved!");
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
      alert(`Error: ${errorMessage}`);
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
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
      alert(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  if (!isModerator) {
    return null;
  }

  return (
    <div className="bg-white rounded-xl shadow-md p-6 mb-6 border-l-4 border-purple-500">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Moderator Panel</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-700 mb-4">Verify Voter</h3>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Voter Address"
              value={voterAddress}
              onChange={(e) => setVoterAddress(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
            />
            <button 
              onClick={handleVerifyVoter} 
              disabled={loading || !voterAddress} 
              className="w-full bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Verifying..." : "Verify Voter"}
            </button>
          </div>
        </div>

        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-700 mb-4">Approve Portfolio</h3>
          <p className="text-sm text-gray-600 mb-4">Enter user address to approve their portfolio:</p>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="User Address"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
              id="approve-address"
            />
            <button
              onClick={() => {
                const address = (document.getElementById("approve-address") as HTMLInputElement).value;
                if (address) handleApprovePortfolio(address);
              }}
              disabled={loading}
              className="w-full bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Approving..." : "Approve Portfolio"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

