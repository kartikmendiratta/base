import type { Contract } from "ethers";
import { useState, useEffect } from "react";

interface Props {
  contract: Contract | null;
  account: string;
}

interface Portfolio {
  owner: string;
  portfolioUrl: string;
  timestamp: string;
  isActive: boolean;
  isApproved: boolean;
}

export function PortfolioSection({ contract, account }: Props) {
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);

  const loadPortfolio = async () => {
    if (!contract || !account) return;
    try {
      const p = await contract.portfolios(account);
      setPortfolio({
        owner: p[0],
        portfolioUrl: p[1],
        timestamp: p[2],
        isActive: p[3],
        isApproved: p[4],
      });
    } catch (error) {
      console.error("Error loading portfolio:", error);
    }
  };

  const handleCreate = async () => {
    if (!contract || !portfolioUrl) {
      alert("Please enter portfolio URL");
      return;
    }
    try {
      setLoading(true);
      const tx = await contract.createPortfolio(portfolioUrl);
      await tx.wait();
      alert("Portfolio created successfully!");
      setPortfolioUrl("");
      await loadPortfolio();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      alert(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (contract && account) {
      loadPortfolio();
    }
  }, [contract, account]);

  return (
    <div className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 border border-slate-200/60 p-8">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xl shadow-lg">
            💼
          </div>
          <h2 className="text-2xl font-bold text-slate-900">My Portfolio</h2>
        </div>
      </div>
      
      {portfolio && portfolio.isActive ? (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-purple-50 via-pink-50 to-purple-50 rounded-2xl p-6 border border-purple-200/60 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <label className="text-xs font-bold text-purple-700 uppercase tracking-wider mb-2 block">Portfolio URL</label>
                <a 
                  href={portfolio.portfolioUrl} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-lg font-semibold text-purple-900 hover:text-purple-700 break-all hover:underline transition-colors inline-flex items-center gap-2 group"
                >
                  <span className="break-all">{portfolio.portfolioUrl}</span>
                  <svg className="w-4 h-4 flex-shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              </div>
              <div className="flex flex-col gap-4">
                <div>
                  <label className="text-xs font-bold text-purple-700 uppercase tracking-wider mb-2 block">Status</label>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 ${portfolio.isApproved ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                    {portfolio.isApproved ? "✅ Approved" : "⏳ Pending Review"}
                  </span>
                </div>
                <div>
                  <label className="text-xs font-bold text-purple-700 uppercase tracking-wider mb-2 block">Created Date</label>
                  <span className="text-slate-700 font-semibold">{new Date(Number(portfolio.timestamp) * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-slate-50 rounded-2xl p-8 border border-slate-200/60">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center text-2xl flex-shrink-0">
                📊
              </div>
              <div>
                <h3 className="font-bold text-slate-900 mb-2">Get Started with Your Portfolio</h3>
                <p className="text-slate-600 leading-relaxed">Submit your portfolio URL to participate in challenges and showcase your investment performance.</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Enter your portfolio URL (e.g., https://myportfolio.com)"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all duration-200 placeholder:text-slate-400 flex-1"
              />
              <button 
                onClick={handleCreate} 
                disabled={loading || !portfolioUrl} 
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-8 py-2.5 rounded-xl font-medium transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {loading ? "Creating..." : "🚀 Create Portfolio"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

