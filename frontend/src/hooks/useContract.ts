import { useState, useEffect } from "react";
import { getContract } from "../utils/contract";

export function useContract() {
  const [contract, setContract] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    const init = async () => {
      try {
        if (window.ethereum) {
          const { contract } = await getContract();
          setContract(contract);
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  return { contract, loading, error };
}

