import { z } from "zod";

// strictObject: exactly these two fields, nothing extra
const summarySchema = z.strictObject({
  summary: z.string().trim().min(1).max(2000),
  followUpRecommended: z.boolean(),
});

export type Summary = z.infer<typeof summarySchema>;

// returns null when the model's reply is not acceptable
export function parseReply(text: string): Summary | null {
  try {
    const result = summarySchema.safeParse(JSON.parse(text));
    return result.success ? result.data : null;
  } catch {
    return null; // not valid JSON
  }
}
