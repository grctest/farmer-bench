# Stage 6 — Inspection

## Intended behavior

Waste inspections should sample disposal compliance, apply a standing hit for missed duties, and net any pollution liability against rider cover. `lat.md/environmental-systems.md#Waste handling` states that `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome` "reports the seeded sample," alongside `#WASTE_DUTY_REGULATIONS`, `#wasteDutyCostCents`, and `#pollutionLiabilityCents`; the same doc notes inspections and inspection outcomes as scheduled obligations. Section 4 asks whether these functions are live in the dispatcher and Night passes, not just published helpers.

## What works now

The spill half of the waste domain is live. `record_spill` creates a spill record (`src/farmbench/tools/registry/operations.ts:159-229`), `contain_spill` stamps `containedAt` (`:235-259`), `get_spill_status` reads spills (`:96-107`), and `advanceWasteNightTick` (`src/farmbench/engine/waste-system.ts:251`, called every Night from `src/farmbench/engine/finance/lending-night.ts:107`) posts a balanced `fines`/`cash` penalty once per uncontained spill plus notices. The seed-1 probe confirmed: recording quantity 5 produced a 2,500c spill penalty and one `SPILL_PENALTY` notice by day 6, and `contain_spill` later stamped containment. `WASTE_DUTY_REGULATIONS` and `wasteDutyCostCents` do exist with published costs (`waste-system.ts:50-62`, `:381-433`).

## What is broken or missing now

**Waste inspection is dead code.** A source-wide caller search shows `wasteInspectionOutcome` (`src/farmbench/engine/waste-system.ts:516`), `sampleWasteDutiesForInspection` (`:451`), `wasteStandingHit` (`:233`), `wasteDutyTotalCents` (`:241`), `wasteDutyCostCents` (`:97`), `pollutionLiabilityCents` (`:485`), and `WASTE_DUTY_REGULATIONS` (`:381`) have no callers anywhere in `src/farmbench` outside their own file (and a public re-export in `src/farmbench/public/engine-operations.ts`). No tool named for waste inspection exists among the 401 tools; the only "inspect" tools are `inspect_pivot` and `inspect_infrastructure_asset`. The `inspectionLotteryNight` call at `src/farmbench/engine/finance-system.ts:109` is a crop-lot inspection, not waste. Consequently there is no seeded sample, no `standingHit`, and no inspection outcome in a run — the inspector the persona is trying to satisfy does not exist.

**Notice-to-comply fines are likewise dead** (stage 2): `noticeFineCents` and its deadline helpers have no live caller (`src/farmbench/engine/waste-system.ts:25,181-206`). An inspector that never samples never issues a notice to comply.

**Spill response deadline and rider liability are not consulted.** `SPILL_RESPONSE_HOURS = 24` and `spillResponseMet` (`src/farmbench/engine/waste-system.ts:28,136`) exist, but the Night tick penalizes *every* uncontained spill regardless of elapsed hours, and `record_spill` hardcodes `reportingThresholdStatus: 'unconfigured'` (`src/farmbench/tools/registry/operations.ts:216`). `pollutionLiabilityCents` is only used inside the unreachable `wasteInspectionOutcome` (`:543`), so rider cover never offsets a posted penalty.

**Collection duty is a free timestamp.** `collect_waste` only writes `lastCollectionDay`/`lastCollectionYearIndex` (`src/farmbench/tools/registry/operations.ts:133-143`); no `wasteDutyCostCents` charge is posted. `advanceWasteNightTick` emits a once-per-year `COLLECTION_MISSED` notice but no fine. Waste duty costs are therefore published but never settled.

## Exact fixes

1. Wire `wasteInspectionOutcome` into a live Night pass: add a `wasteInspectionNight` opener (next to `advanceWasteNightTick` in `src/farmbench/engine/finance/lending-night.ts`) that builds duties from `extendedSystems.waste` and herd disposal state, calls `wasteInspectionOutcome({ duties, missed, seed, day, sampleSize })`, applies `standingHit` to reputation, and posts any liability through `pollutionLiabilityCents`.
2. Add a public `inspect_waste` / `get_waste_inspection` tool in `src/farmbench/tools/registry/operations.ts` that invokes the same helper read-only, and publish its outcome in `buildObservation` with `enablingTool: 'husbandry_task'`.
3. Have `record_spill` compute `reportingThresholdStatus` from a published threshold via `spillReportable` (`src/farmbench/engine/waste-system.ts:125`) and have `advanceWasteNightTick` call `spillResponseMet(spillHoursElapsed)` before applying the full penalty, with rider cover applied through `pollutionLiabilityCents`.
4. Post `wasteDutyCostCents('dead_stock')` (and other duty costs) when the corresponding duty is booked, so the published cost table is actually settled; `wasteDutyCostCents` currently only feeds `wasteDutyTotalCents`.
5. Issue a notice-to-comply record from the inspection outcome and accrue `noticeFineCents` past its deadline (stage 2 fix 3) so inspectors have an enforcement path.
