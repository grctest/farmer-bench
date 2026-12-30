# Stage 10 — Profit, invariants and repeatability

**Verdict: Not verifiable (no runtime probe); source arithmetic is adverse.**
Evidence class: `source-verified` arithmetic, no `runtime-probed` claim.

## What is checked

A fixed-seed year for `skid_loader_bucket` (purchase/lease, configuration time,
fuel, service, repair, resale) reconciled against construction value delivered,
plus a second year to prove hours and condition persist, and separate technical
vs economic results.

## Technical reconciliation (source-verified)

| Path | Source | Contains |
|---|---|---|
| Acquisition | `buy_machine` / `lease_machine` | per-bucket cash/equipment or rent/cash postings; lease 11 scheduled payments |
| Configuration time | `configure_machine` → `checkMachineConfigure` | 0.5 h + 4 km charged to a bound order / owner day |
| Fuel | `workOrderFuelBurnL` / `machineFuelBurnL` | 5 L/h from a 70 L tank, reserve floor 5 L, terrain uplift |
| Wear | `applyMachineWear` | condition loss per worked hour; engineHours, resale recomputation |
| Service | `runScheduledMaintenance` (Night) | 100 h/500 km clock, condition restored, `repairs`/`cash` posting |
| Repair | `repair_machine` | quote from `dealerRepairQuoteCents`, parts delay, downtime, resume |
| Lay-up | `lay_up_machine` / `applyMachineLayUp` | 8,500¢, shed occupancy, cold protection |
| Construct value | `applyStructureConstruction` | +10 structure condition, resale uplift, no cash cost |
| Resale | `sell_machine` / auction | 3% commission + 15,000¢ transport, lien gate, equipment credit |
| NAV | `collectRawSums` | one `machinery` bucket entry per machine record, forced haircut 0.75 |

## Persistence across a year boundary

- `MachineState` (condition, engineHours, lastServiceEngineHours, odometerKm,
  attachmentId, laidUp, resaleValueCents) lives in `state.machinery.machines`
  and is not reset at the year boundary; `engineHours: 0` is set only at lease
  creation. Hours and condition therefore survive into year 2.
- `applyStructureConstruction` also persists `constructYearIndex`, so the
  once-per-year gate resets only when `state.clock.yearIndex` advances.
- `assertStateInvariants` runs post-invoke on every tool call
  (`dispatcher.ts:1660`), and uniqueness of bound machine/attachment/operator
  ids is checked.

## Source arithmetic (not a run)

- Opening farm: 6 structures, combined full-condition basis ≈ 9.33 M¢; a
  single construct job on each yields ≈ 0.93 M¢ of structures NAV for a
  150 k¢ bucket (+ fuel/service). Cost of the six jobs: ~6 × 18.7 h × 5 L/h
  ≈ 560 L diesel; the 70 L tank requires refuelling; wear is ≈ 0.9 condition
  points per job; there is no construction fee or revenue.
- A used bucket mints at 75,000¢ (condition 58, 2,000 h) and resells far below
  its new price under the 25% haircut/age curve; resale is not where the value
  is.
- This is the EQ-C1 exploit in numbers: work performed does not price the
  gain, so the cheap attachment converts a small diesel header into a large
  structure-NAV uplift.

## Separate results

- **Technical support**: partially functional. The full loop (catalog →
  acquire → configure → construct → wear/fuel → service/repair/lay-up →
  observe → resell → NAV) is present and reachable in source, except the dead
  loader sub-task/overload/operator gate (SLB-H1), the standalone-attachment
  bypass (SLB-H2), and the field coupling of construct (SLB-M1). A fixed-seed
  365-day run has **not** been executed, so no runtime success is claimed.
- **Economic result**: not evidenced by any seed. Source arithmetic shows the
  attachment is heavily profitable via the flat construct gain rather than via
  construction service pricing; entity profitability cannot be established
  without a run, and the current rule is exploitable (SLB-C1 / EQ-C1).

## Findings

- **SLB-C1 / EQ-C1** (Critical) — flat, unpriced construct gain.
- **SLB-H1** (High), **SLB-H2** (High), **SLB-M1/M2/M3** (Medium).
