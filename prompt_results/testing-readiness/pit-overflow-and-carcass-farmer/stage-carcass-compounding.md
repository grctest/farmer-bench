# Stage: carcass compounding and pathogen seeding

Path: leave dead stock undisposed past the deadline for several nights.
Design authority: `lat.md/environmental-systems.md#Waste handling`,
`lat.md/livestock-systems.md#Disposal compounding and pen recovery actions`.

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | Disposal via `manage_predation action=dispose` (notice enabling tool, `src/farmbench/engine/predation.ts:818`). |
| Reachable | yes | `staleDisposalClock` derives lateness from death vs dispose movements (`src/farmbench/engine/livestock-husbandry.ts:1562-1594`). |
| Executed | yes (source) | Night caller `src/farmbench/engine/finance/lifecycle-night.ts:51` → `advanceDisposalCompounding` (`livestock-husbandry.ts:1675`). |
| Effective | partial | Charge, standing complaint and outbreak seed are live, but only for the first night per death (F1). |
| Observable/recoverable | yes | `DISPOSAL_COMPOUND` notice (`livestock-husbandry.ts:1776-1791`), `DEAD_STOCK_OVERDUE` notice with enabling tool (`predation.ts:807-821`), and `disposalCompoundingPreview` discloses the would-be charge. |
| Settled/durable | yes | `disposalCompoundedMovementIds` persists settlement keys, capped at 512 (`livestock-husbandry.ts:1766-1775`). |
| Repeatable/economical | no | The persisted key set suppresses every later night for the same death (F1). |

## Per-stage trace

- Engine mutation: `advanceDisposalCompounding` walks herds, finds stale
  deaths, prices `disposalCompoundCharge(daysLate)`, posts a balanced
  `fines`/`cash` entry clamped to available cash, records a neighbour complaint,
  and seeds an `enteric` outbreak on the `disposal.avian` stream
  (`livestock-husbandry.ts:1675-1795`).
- Pricing: `disposalCompoundCharge` is geometric, base 1,500c × 1.5^late,
  capped 30,000c; outbreak probability 0.03/late day capped 0.25
  (`livestock-husbandry.ts:1645-1662`). `DISPOSAL_COMPOUND_PATHOGEN` is
  `'enteric'` (`:1540`).
- Persisted guard: on the first late night, every outstanding death key is added
  to `settled` and persisted (`:1766-1775`). On the next night the same keys are
  found (`:1687-1702`) and the herd is skipped, so the charge never grows with
  lateness across nights.
- Observation: notices are keyed per herd/year/day, but the settlement guard
  returns before the notice block (`livestock-husbandry.ts:1702` vs `:1776`), so
  only the first late night posts a notice; the missing nightly charge is
  therefore silent rather than re-announced.
- Source symbol: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`,
  `#disposalCompoundCharge`, `#DISPOSAL_COMPOUND_PATHOGEN`.
- Evidence class: source-verified.

## Assessment

The intended "compounding" is defeated by the idempotence key. The key was
meant to stop double posting across Night re-runs, but it is never cleared, so
it also stops the next night's (larger) charge. See finding F1.
