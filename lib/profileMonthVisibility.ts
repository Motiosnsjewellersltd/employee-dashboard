// Display-only month rules. Leave accrual, balances and stored records are unchanged.
export function profileMonthKey(monthYear: string): number | null {
  const match = String(monthYear || "").trim().match(/^(0?[1-9]|1[0-2])\/(\d{4})$/);
  return match ? Number(match[2]) * 12 + Number(match[1]) - 1 : null;
}

export function joiningMonthKey(doj?: string | null): number | null {
  const text = String(doj || "").trim();
  const local = text.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/);
  if (!local && !iso) return null;
  const year = Number(local ? local[3] : iso![1]);
  const month = Number(local ? local[2] : iso![2]);
  const day = Number(local ? local[1] : iso![3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (year < 1000 || date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return year * 12 + month - 1;
}

export function isProfileMonthSinceJoining(monthYear: string, doj?: string | null): boolean {
  const joining = joiningMonthKey(doj), month = profileMonthKey(monthYear);
  // An absent/invalid joining date must not hide all existing employee records.
  return joining === null || month === null || month >= joining;
}
