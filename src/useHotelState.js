import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";

export function useHotelState() {
  const { token, isAuthenticated, authHeaders } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(
    async (silent = false) => {
      if (!isAuthenticated || !token) {
        setData(null);
        setLoading(false);
        return;
      }
      if (!silent) setError("");
      try {
        const res = await fetch("/api/state", { headers: authHeaders() });
        if (res.status === 401) {
          setData(null);
          if (!silent) setError("Please sign in to load hotel records.");
          return;
        }
        if (!res.ok) throw new Error(`Failed to load hotel state (${res.status})`);
        const json = await res.json();
        setData(json);
      } catch (err) {
        if (!silent) setError(err instanceof Error ? err.message : "Network error");
      } finally {
        setLoading(false);
      }
    },
    [isAuthenticated, token, authHeaders],
  );

  useEffect(() => {
    refresh();
    if (!isAuthenticated) return;
    const id = setInterval(() => refresh(true), 15000);
    return () => clearInterval(id);
  }, [refresh, isAuthenticated]);

  const sendChat = useCallback(
    async ({ guestId, message, language }) => {
      const res = await fetch("/api/agent/chat", {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ guestId, message, language }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || `Request failed (${res.status})`);
      }
      setData((prev) => ({
        ...json.state,
        metrics: json.metrics,
        folioTotalsByGuest: json.state?.folioTotalsByGuest || prev?.folioTotalsByGuest,
      }));
      await refresh(true);
      return json;
    },
    [refresh, authHeaders],
  );

  const decideApproval = useCallback(
    async (id, decision, note = "") => {
      const res = await fetch(`/api/approvals/${id}/decision`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ decision, note }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Approval action failed");
      await refresh(true);
      return json;
    },
    [refresh, authHeaders],
  );

  const updateTask = useCallback(
    async (id, patch) => {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Task update failed");
      await refresh(true);
      return json;
    },
    [refresh, authHeaders],
  );

  const retryTask = useCallback(
    async (id) => {
      const res = await fetch(`/api/tasks/${id}/retry`, {
        method: "POST",
        headers: authHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Retry failed");
      await refresh(true);
      return json;
    },
    [refresh, authHeaders],
  );

  const savePreference = useCallback(
    async (guestId, key, value, consented) => {
      const res = await fetch(`/api/guests/${guestId}/preferences`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ key, value, consented }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save preference");
      await refresh(true);
      return json;
    },
    [refresh, authHeaders],
  );

  const resetDemo = useCallback(async () => {
    const res = await fetch("/api/reset", {
      method: "POST",
      headers: authHeaders(),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || "Failed to reset demo data");
    await refresh(true);
  }, [refresh, authHeaders]);

  return {
    data,
    loading,
    error,
    refresh,
    sendChat,
    decideApproval,
    updateTask,
    retryTask,
    savePreference,
    resetDemo,
  };
}

export function formatMoney(n) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(n) || 0);
}

export function formatSlaCountdown(deadlineIso, status) {
  if (status === "completed") return "Done";
  const diffMin = Math.round((Date.parse(deadlineIso) - Date.now()) / 60000);
  if (diffMin <= 0) return `${Math.abs(diffMin)}m overdue`;
  return `${diffMin}m left`;
}

export function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}
