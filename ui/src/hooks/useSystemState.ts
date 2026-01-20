import { useEffect, useState } from "react";
import { getSystemStatus, SystemState } from "../api/rust";

export const useSystemState = (pollingInterval = 1000) => {
  const [state, setState] = useState<SystemState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchState = async () => {
      try {
        const data = await getSystemStatus();
        setState(data);
        setError(null);
      } catch (err) {
        console.error("Failed to fetch system state:", err);
        setError(String(err));
      }
    };

    fetchState();
    const interval = setInterval(fetchState, pollingInterval);

    return () => clearInterval(interval);
  }, [pollingInterval]);

  return { state, error };
};
