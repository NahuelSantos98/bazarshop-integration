const BAZAR_TIMEZONE = "America/Argentina/Buenos_Aires";

export function todayIsoDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BAZAR_TIMEZONE,
  }).format(new Date());
}

export function todayLocalDayUtcRange() {
  const date = todayIsoDate();
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  const nextDate = next.toISOString().slice(0, 10);

  return {
    date_from: `${date}T03:00:00.000Z`,
    date_to: `${nextDate}T02:59:59.999Z`,
  };
}
