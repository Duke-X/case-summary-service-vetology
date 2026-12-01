import { useState } from "react";
import { CaseList } from "./CaseList";

export function App() {
  const [clinicId, setClinicId] = useState("clinic-a");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  return (
    <main>
      <h1>Case summaries</h1>

      <div className="filters">
        <label>
          Clinic{" "}
          <select value={clinicId} onChange={(e) => { setClinicId(e.target.value); setPage(1); }}>
            <option value="clinic-a">Clinic A</option>
            <option value="clinic-b">Clinic B</option>
          </select>
        </label>

        <label>
          Status{" "}
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All</option>
            <option value="draft">Draft</option>
            <option value="final">Final</option>
          </select>
        </label>
      </div>

      {/* a new key means a fresh list, so one clinic's data never stays on screen for another */}
      <CaseList
        key={`${clinicId}-${status}-${page}`}
        clinicId={clinicId}
        status={status}
        page={page}
        onPageChange={setPage}
      />
    </main>
  );
}
