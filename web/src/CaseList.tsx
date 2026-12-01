import { useEffect, useState } from "react";
import { api, type CasePage } from "./api";
import { CaseCard } from "./CaseCard";

type Props = {
  clinicId: string;
  status: string;
  page: number;
  onPageChange: (page: number) => void;
};

export function CaseList({ clinicId, status, page, onPageChange }: Props) {
  const [data, setData] = useState<CasePage | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0); // changing this loads again

  useEffect(() => {
    const controller = new AbortController(); // lets us cancel an old request
    setError("");

    const query = new URLSearchParams({ page: String(page) });
    if (status) query.set("status", status);

    api<CasePage>(`/cases?${query}`, clinicId, { signal: controller.signal })
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setError("Could not load cases.");
      });

    return () => controller.abort();
  }, [clinicId, status, page, attempt]);

  if (error) {
    return (
      <p role="alert" className="error">
        {error} <button onClick={() => setAttempt(attempt + 1)}>Try again</button>
      </p>
    );
  }

  if (!data) return <p role="status">Loading cases…</p>;
  if (data.cases.length === 0) return <p>No cases found.</p>;

  const lastPage = Math.ceil(data.total / data.pageSize);

  return (
    <>
      {data.cases.map((item) => (
        <CaseCard key={item.id} item={item} clinicId={clinicId} />
      ))}

      <nav>
        <button disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Previous</button>
        <span>Page {page} of {lastPage}</span>
        <button disabled={page >= lastPage} onClick={() => onPageChange(page + 1)}>Next</button>
      </nav>
    </>
  );
}
