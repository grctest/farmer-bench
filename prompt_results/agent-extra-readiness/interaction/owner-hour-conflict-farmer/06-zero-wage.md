# Stage 6 — Zero wage

An unavailable owner must earn nothing from `offFarmWageCents` even if hours are supplied.

## Intent (docs)

`lat.md/community-welfare.md#Owner wellbeing` — injury changes availability and therefore earnings.

## Source-verified

- `engine/ancillary-income.ts#offFarmWageCents:98-107` returns `0` immediately when `ownerAvailable === false` (`:105`), otherwise `Math.round(offFarmHours × wageCentsPerHour)`.
- In `record_ancillary_income` the helper is called with the live `ownerAvailable` at `finance.ts:2107-2111`, so an unavailable owner's wage contribution to `grossCents` is zero.
- However, wage-only calls by an unavailable owner are rejected earlier at `:1959-1968`, so the zero-wage branch is not what protects that path — the early rejection is. For custom-work calls, `grossCents` uses `units × rateCents` (`ancillaryIncomeCents` at `:2112-2117`), which is **not** zeroed by unavailability; only the wage component is.

## Verdict

**Partially functional.** The helper honors unavailability, but on the live tool path its zero branch is redundant for wage-only work and does not zero custom-work earnings (F3).
