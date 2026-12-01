import { useState } from "react";
import { api, type Case, type Summary } from "./api";

export function CaseCard({ item, clinicId }: { item: Case; clinicId: string }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setLoading(true);
    setError("");
    try {
      setSummary(await api<Summary>(`/cases/${item.id}/summary`, clinicId, { method: "POST" }));
    } catch {
      setError("Could not create a summary. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <article>
      <h2>
        {item.patientName} <small>{item.species} · case {item.id}</small>
        <span className={`badge ${item.status}`}>{item.status}</span>
      </h2>
      <p className="date">{new Date(item.createdAt).toLocaleDateString()}</p>
      <p>{item.findings}</p>

      {!summary && (
        <button onClick={generate} disabled={loading}>
          {loading ? "Generating…" : "Generate summary"}
        </button>
      )}

      {error && <p role="alert" className="error">{error}</p>}

      {summary && (
        <section className="summary">
          <strong>Summary for the pet owner (needs review)</strong>
          <p>{summary.summary}</p>
          <p>Follow-up recommended: {summary.followUpRecommended ? "Yes" : "No"}</p>
        </section>
      )}
    </article>
  );
}
