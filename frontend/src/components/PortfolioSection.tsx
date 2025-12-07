import { useState, useEffect } from "react";
import { ethers } from "ethers";

interface Props {
  contract: any;
  account: string;
  onUpdate: () => void;
}

export function PortfolioSection({ contract, account, onUpdate }: Props) {
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [portfolio, setPortfolio] = useState<any>(null);
  const [checking, setChecking] = useState(false);

  const loadPortfolio = async () => {
    if (!contract || !account) return;
    try {
      setChecking(true);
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
    } finally {
      setChecking(false);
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
      onUpdate();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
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
    <div className="card">
      <h2>My Portfolio</h2>
      {portfolio && portfolio.isActive ? (
        <div className="portfolio-info">
          <p><strong>URL:</strong> {portfolio.portfolioUrl}</p>
          <p><strong>Status:</strong> {portfolio.isApproved ? "✅ Approved" : "⏳ Pending Approval"}</p>
          <p><strong>Created:</strong> {new Date(Number(portfolio.timestamp) * 1000).toLocaleDateString()}</p>
        </div>
      ) : (
        <>
          <input
            type="text"
            placeholder="Portfolio URL (e.g., https://myportfolio.com)"
            value={portfolioUrl}
            onChange={(e) => setPortfolioUrl(e.target.value)}
            className="input"
          />
          <button onClick={handleCreate} disabled={loading || !portfolioUrl} className="btn">
            {loading ? "Creating..." : "Create Portfolio"}
          </button>
        </>
      )}
    </div>
  );
}

