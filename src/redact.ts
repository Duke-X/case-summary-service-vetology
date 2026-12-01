export type Owner = { ownerName: string; ownerPhone: string };

// makes characters like . or ( mean themselves inside a pattern
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// any run of 7 or more digits, allowing spaces, dots, dashes and brackets between them
const ANY_PHONE = /\+?\d(?:[\s().-]*\d){6,}/g;

export function redact(text: string, owner: Owner) {
  let result = text;

  // 1. this owner's phone number, however it is spaced
  const digits = owner.ownerPhone.replace(/\D/g, "");
  if (digits) {
    const phone = new RegExp(digits.split("").join("[\\s().-]*"), "g");
    result = result.replace(phone, "[PHONE]");
  }

  // 2. any other phone-like number
  result = result.replace(ANY_PHONE, "[PHONE]");

  // 3. the owner's full name, then each part of it (whole words only)
  const name = owner.ownerName.trim();
  const parts = [name, ...name.split(/\s+/)].filter((part) => part.length > 1);
  for (const part of parts) {
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escape(part)}(?![\\p{L}\\p{N}])`, "giu");
    result = result.replace(pattern, "[OWNER]");
  }

  return result;
}
