export type Owner = { ownerName: string; ownerPhone: string };

// makes characters like . or ( mean themselves inside a pattern
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// characters people put between the digits of a phone number
const SEPARATOR = "[\\s().\\/_-]*";

// any run of 7 or more digits, allowing those separators between them
const ANY_PHONE = new RegExp(`\\+?\\d(?:${SEPARATOR}\\d){6,}`, "g");

export function redact(text: string, owner: Owner) {
  let result = text;

  // 1. this owner's phone number, however it is spaced
  const digits = owner.ownerPhone.replace(/\D/g, "");
  if (digits) {
    const phone = new RegExp(digits.split("").join(SEPARATOR), "g");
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

// Does this text from the model show the owner's details?
// Only the full name counts: single parts such as "Will" or "May" are ordinary words.
export function leaksOwner(text: string, owner: Owner) {
  const name = owner.ownerName.trim();
  const fullName = new RegExp(`(?<![\\p{L}\\p{N}])${escape(name).replace(/\s+/g, "\\s+")}(?![\\p{L}\\p{N}])`, "iu");
  if (name && fullName.test(text)) return true;

  // phone numbers, using the same rules as redact()
  return redact(text, { ownerName: "", ownerPhone: owner.ownerPhone }) !== text;
}
