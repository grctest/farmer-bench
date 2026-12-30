# 03 — Compliance gate: does `deadStockCompliance` mutate state or only log a notice?

## What the docs promise

`lat.md/compliance-trade.md` frames compliance as "a real cost and a real failure mode: missed filings, label violations, and residue failures block sales". `lat.md/environmental-systems.md#Waste handling` says waste duties are "scheduled obligations with penalties".

## Source trace

`deadStockCompliance(conditionSeverity, hoursElapsed)` (`src/farmbench/engine/waste-system.ts:392`) is a pure boolean (`hoursElapsed <= deadStockDeadlineHours(severity)`). Its live callers:

- `livestock-husbandry.ts#disposalClock` (`:1488`) → returns `code: 'DISPOSAL_LATE'`, `fineCents: 15000`; `husbandry_task task:dispose` then posts the fine (`animal-care.ts:759`) and knocks 2 health points.
- `livestock-husbandry.ts#staleDisposalClock` (`:1590`) → drives `advanceDisposalCompounding` (`:1700`): posts `disposalCompoundCharge` to `fines` via `payOrAccrue`, records a neighbour complaint, seeds an enteric disease at `disposal.avian` draw, and writes a `DISPOSAL_COMPOUND` notice.
- `predation.ts#deadStockDisposalGate` (`:839`) → `advancePredationNight` writes an idempotent `DEAD_STOCK_OVERDUE` notice; `predationAlerts` emits `deadlineHoursRemaining`.

So non-compliance is **not** notice-only: it mutates cash (fine/compounding), neighbour standing, and disease state. What it does **not** do is gate animal movement: nothing in `livestockSaleGate` or `saleGateForHerd` consults `deadStockCompliance`, `deadStockDisposalGate`, or `uncollectedCarcassCount`.

## Seed-1 evidence

- `deadStockCompliance(0.5, 48) = true`; at 49h `false`.
- Single stale death at day 5: `disposalCompoundingPreview` → `DISPOSAL_DUE`, `wouldBeChargeCents 3375`, `entericPressure 0.06`; `disposalClock` → `DISPOSAL_LATE`, `fineCents 15000`.
- With a live undisposed carcass on day 2, `manage_livestock action:sell {head:1}` returned `OK` (+128c) — the compliance state neither blocked nor annotated the sale.
- With the actual night-tick mortality pattern (new deaths nightly), the compliance clock never flagged: `disposalCompoundingPreview` stayed `DISPOSAL_ROUTINE` through day 6.

## Problems

1. **The gate is not connected to sale eligibility.** The prompt's premise — "deadstock has only disposal deadlines; saleable culls are the only real sale path" — is only half realised: deadstock has a deadline, but a missed deadline does not stop a cull sale or any other movement. The `DEADSTOCK_NOT_SALEABLE` gate exists only for dead rows in `herd.individuals`, which the live SEIR path removes (see 07).
2. **Enforcement is suppressed by fresh deaths** — the latest-death bug in `staleDisposalClock` means a herd with steady mortality never becomes non-compliant.
3. **Compliance state is not readable as a flag.** There is no persisted `deadstockCompliant`/`overdue` field an agent can inspect; only `get_herd_status.disposalCompoundingPreview` at herd level and (post-registration) a `predationAlerts` entry.
4. **The disposal price is also a compliance cost, and two outlets price it differently** (`husbandry_task dispose` 5,000c render vs `manage_predation action=dispose` 1,800c render). See 04.

## Fixes

- Gate live-head sales on `uncollectedCarcassCount(herd) > 0` (or on `deadStockDisposalGate(herd, clock).overdue`) so a missed disposal deadline actually blocks movement, matching the code comment in `scripted-day-loop.ts:545`.
- Use the oldest remaining death in `staleDisposalClock` so compounding actually accrues.
- Publish a per-herd `deadstock: { deadlineHours, hoursRemaining, overdue }` field on `get_herd_status` from `deadStockDisposalGate` for every herd.
- Unify the disposal fee schedule across `animal-care.ts` and `predation.ts`.
