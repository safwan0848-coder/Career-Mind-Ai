import { useEffect, useState } from "react";
import { getHealthStatus } from "../services/api";

function BackendStatus() {
  // These state variables store the connection status and message.
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Checking backend connection...");

  useEffect(() => {
    // This function runs when the page loads.
    async function checkBackend() {
      try {
        const data = await getHealthStatus();
        setStatus("success");
        setMessage(data.message);
      } catch (error) {
        setStatus("error");
        setMessage("Could not connect to the Django backend.");
      }
    }

    checkBackend();
  }, []);

  // Choose simple colors based on the connection status.
  let boxClass = "border-slate-200 bg-slate-50 text-slate-700";
  if (status === "success") {
    boxClass = "border-emerald-200 bg-emerald-50 text-emerald-800";
  }
  if (status === "error") {
    boxClass = "border-red-200 bg-red-50 text-red-700";
  }

  return (
    <div className={"rounded-lg border px-4 py-3 text-sm " + boxClass}>
      <p className="font-medium">Backend status: {status}</p>
      <p className="mt-1">{message}</p>
    </div>
  );
}

export default BackendStatus;
