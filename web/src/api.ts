export type Case = {
  id: number;
  species: string;
  patientName: string;
  findings: string;
  status: "draft" | "final";
  createdAt: string;
};

export type CasePage = { cases: Case[]; page: number; pageSize: number; total: number };

export type Summary = { summary: string; followUpRecommended: boolean };

// one place for all requests, so the clinic header is never forgotten
export async function api<T>(url: string, clinicId: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { ...options, headers: { "X-Clinic-Id": clinicId } });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return (await response.json()) as T;
}
