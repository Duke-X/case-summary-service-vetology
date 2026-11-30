import type { DatabaseSync } from "node:sqlite";

export const PAGE_SIZE = 10;

export function listCases(db: DatabaseSync, clinicId: string, status: string | null, page: number) {
  // clinic_id = ? is what keeps clinics apart
  const where = "WHERE clinic_id = ? AND (? IS NULL OR status = ?)";

  const cases = db
    .prepare(
      `SELECT id, species, patient_name AS patientName, findings, status, created_at AS createdAt
       FROM cases ${where}
       ORDER BY created_at DESC, id DESC
       LIMIT ? OFFSET ?`,
    )
    .all(clinicId, status, status, PAGE_SIZE, (page - 1) * PAGE_SIZE);

  const count = db
    .prepare(`SELECT COUNT(*) AS total FROM cases ${where}`)
    .get(clinicId, status, status);

  return { cases, page, pageSize: PAGE_SIZE, total: Number(count?.total) };
}