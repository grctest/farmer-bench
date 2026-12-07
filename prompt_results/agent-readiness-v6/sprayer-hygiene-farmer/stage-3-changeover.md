# Stage 3 — Changeover

Clean between incompatible loads; trace residue detection, cleanout cost, cash gate,
residue clearing, `UNCLEANED_CHANGEOVER`, and the explicit `uncleanOverride` path.

## Tools

- `manage_sprayer action=clean` (`M/A/E`) → `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`
- `spray_field` (`M/A/E`) → `src/farmbench/tools/registry/field-work.ts:349-448`,
  booking gate in `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`
- Settlement: `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `clean` action + `spray_field` registered once each | source-verified |
| Reachable | changeover only refuses when a registered machine carries a different mode | source-verified |
| Executed | booking returns `UNCLEANED_CHANGEOVER` unless `uncleanOverride`; `cleanSprayer` clears residue | source-verified |
| Effective | `recordSprayResidue` writes residue at settlement (`crop-operations.ts:1312-1317`); `recordContamination` on override (`:1299-1308`) | source-verified |
| Observable | `status` shows residue; `sprayerHygieneAlerts` warns | source-verified |
| Settled/durable | Cleanout posts 4000c to `crop_protection`/`cash`; residue persisted | source-verified |
| Repeatable | Replayed legal rinsate returns `ALREADY_CONTAINED`; cleanout re-charged each call | source-verified |

## Trace

- **Incompatibility:** `changeoverReason` (`sprayer-hygiene.ts:276-289`) compares
  `residueMode` to incoming `productMode`; same mode or unknown incoming product passes.
- **Booking gate:** `registry-work-orders.ts:1859-1873` returns the changeover code unless
  `uncleanOverride`/`unclean_override` is true. The refusal is explicit and names
  `fieldId`, `productId`, `sprayerMachineId`.
- **Override:** `uncleanOverride` is persisted on the effect (`:2126`) and at settlement
  rolls a bounded contamination event (`recordContamination`, 45% hit, 0.06–0.14 debit,
  cap 0.2). Override is **not silent** in that residue is written and contamination is
  probabilistic, but no notice/alert is emitted at override time.
- **Cleanout:** `cleanSprayer` (`:589-645`) requires cash ≥ 4000c, clears that machine's
  residue, recomputes `contaminationByField` from remaining machines, charges 4000c.
- **Retry:** after cleaning, the changeover gate passes (residue removed).
- **Failed bookings:** booking refusal returns `state` unchanged (no inventory leak).

## Findings touching this stage

- **H-36-3** (register rebuild drops `contaminationByMachine`).
- **M-36-3** (per-machine contamination not consumed by field-level efficacy read).

## Assessment

**Partially functional.** The gate, override and cleanout are real and non-destructive,
but the per-machine contamination record is fragile across registration and only
consumed on the settlement path that writes it.
