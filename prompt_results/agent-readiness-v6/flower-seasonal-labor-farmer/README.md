# Prompt: The flower seasonal-labor farmer (peak cutting crew and delivery commitments)

Static audit report for `prompts/scenario-prompts/98-flower-seasonal-labor-farmer.md`.
First derived from source on 2026-12-29; remediated and re-verified on 2026-12-31.

## Audit record

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded, **not executed**) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts:236`) |
| Opening scenario | `standard` — 40-acre `F-001` split into two 20-acre realism zones, starting cash `10,000,000`c (`src/farmbench/engine/scenario.ts:80,704`) |
| Active domains at opening | `farm`, `machinery`, `storage` (no `livestock`/`apiary`; `src/farmbench/engine/active-domains.ts`) |
| Horizon | 365 days × 4 phases (M/A/E/N) = 1,460 ticks |
| Evidence classes | **source-verified** for every material claim; focused runtime tests added for every remediated finding |

## Verdict (post-remediation, 2026-12-31)

**Fully functional** at the source and focused-test level.

- **Technical support: implemented and verified.** Every open finding SL-01..SL-17 is
  remediated in source and covered by a focused regression test. A 20-acre flower cut on the
  opening field scale now settles with a qualified cutting crew (per-hand share, crew and
  specialty gate, ramp/skill value, per-bunch cost); the hired crew gates the hand harvest;
  florist delivery commitments can be booked in bunches and are consumed by a same-day sale;
  and the dead helpers now have live callers.
- **Economic result: not re-probed** with a fixed-seed 365-day run, which remains outside
  this focused verification pass. The core cut loop now settles at the opening field scale
  instead of being refused `OPERATOR_EXHAUSTED`, so the previously impossible path is
  reachable; persona profitability is not claimed from tests alone.
- Remediation details: see "Implementation status" at the end of
  [findings-and-fixes.md](findings-and-fixes.md) and the refreshed
  [verification.md](verification.md).

## Report contents

- [verification.md](verification.md) — anchor, caller, evidence-class verification, remediation runs
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes, regressions and implementation status
- [01-orientation.md](01-orientation.md) — discovery before the bloom peak
- [02-peak-hiring.md](02-peak-hiring.md) — hire market, peak pricing, ramp
- [03-scheduling-cuts.md](03-scheduling-cuts.md) — schedule, standing duty, work-order binding
- [04-crew-development.md](04-crew-development.md) — training, performance, morale
- [05-fatigue-ppe-safety.md](05-fatigue-ppe-safety.md) — fatigue, PPE, injury, inspection
- [06-payroll-compliance.md](06-payroll-compliance.md) — payroll, filings, workers' comp
- [07-per-cut-cost-delivery.md](07-per-cut-cost-delivery.md) — per-cut cost and florist delivery
- [08-profit-repeatability.md](08-profit-repeatability.md) — cash/NAV reconciliation and repeatability

## Current finding status (post-remediation)

| Id | Severity | Status | One-line |
|---|---|---|---|
| SL-01 | Critical | Implemented and verified | Field cut hours divided across the published crew; a 20-acre cut settles instead of refusing `OPERATOR_EXHAUSTED` |
| SL-02 | High | Implemented and verified | Hired qualified cutters gate the hand harvest; the custom contractor route remains |
| SL-03 | High | Implemented and verified | `flower_cutter` specialty binds flower harvests; `flower_cut` duty is rosterable |
| SL-05 | High | Implemented and verified | Same-day sales consume florist bookings; direct delivery slots bookable; `flower_cut` duty exists |
| SL-07 | High | Implemented and verified | Skill/performance/fatigue/ramp change flower cut value and hours |
| SL-08 | Medium | Implemented and verified | Flower NAV bucket present (FF-05) |
| SL-09 | Medium | Implemented and verified | Postings persist bunches and `costPerBunchCents`; budget exposes it |
| SL-10 | Medium | Implemented and verified | Partial holding and multiple coolers allowed (FF-06) |
| SL-11 | Medium | Implemented and verified | `flower_cut` peak phase covers the June–September cut windows; `seasonalCrewDemand` has a production caller |
| SL-12 | Medium | Implemented and verified | Queued short-crew harvest order raises an alert naming `manage_harvest` |
| SL-13 | Medium | Implemented and verified | Ramp readout uses the onboarding phase (16 d peak / 14 d off-peak) |
| SL-14 | Low | Implemented and verified | `safetyIncidentRate` delegates to `safetyHazardRate` |
| SL-15 | Low | Implemented and verified | Flower cooler alerts and capacity gate name `sell_direct` (FF-09) |
| SL-16 | Low | Implemented and verified | Delivery miss penalty is unit-aware and reports the unit |
| SL-17 | Low | Implemented and verified | Tautological `payrollDepositCents` telemetry removed |

Resolved items from the prompt are confirmed and **not** re-reported as open: SL-04
(`applyFlowerHarvestCompletion` posts `Flower cut labour` sized by
`handHarvestLabourRequirementForCrop`/`flowerCutHoursValueFactor`), SL-06 (`flower_cull`) and
AUD-03 (`buyerStandingBlock`).

## Pre-remediation findings snapshot (2026-12-29 audit — preserved evidence)

| Id | Severity | Status at audit | One-line |
|---|---|---|---|
| SL-01 | Critical | Open | Whole-field flower cut hours are compared to one worker's 1.5× shift cap; any cut > ~1.5 acres is refused `OPERATOR_EXHAUSTED` |
| SL-02 | High | Open | Hired cutting crew does not gate the cut; only a paid custom contractor crew satisfies `handHarvestCrewCovers` |
| SL-03 | High | Open | `flower_cutter` specialty cannot bind a harvest (`SPECIALTY_FOR_OPERATION.harvest = machine_operator`); `flower_cut` duty is unreachable |
| SL-05 | High | Half-resolved | Florist delivery bookings are never consumed by the sale; a fulfilled booking is penalised as a miss next Night, and no duty links a crew to the window |
| SL-07 | High | Open | Skill/performance/training/ramp do not change flower-cut speed, quality or pay (`workerSkillFactor` is not applied) |
| SL-08 | Medium | Open | No flower-specific NAV bucket (FF-05) |
| SL-09 | Medium | Open | No per-stem/per-bunch labour cost basis on the cut posting |
| SL-10 | Medium | Open | Single 2,400-bunch cooler + whole-lot capacity gate deadlocks the opening-scale cut (FF-06) |
| SL-11 | Medium | Open | `seasonalCrewDemand` has no production caller; peak hire phase covers only the September cut window |
| SL-12 | Medium | Open | Short cutting crew is returned at booking time only; no observation alert names `manage_harvest` |
| SL-13 | Medium | Open | `crewPayRampProjection` passes clock phase instead of onboarding phase to the ramp read |
| SL-14 | Low | Open | `safetyHazardRate` has no production caller |
| SL-15 | Low | Open | Flower cooler alerts still point at `sell_product`, which cannot sell raw flower lots |
| SL-16 | Low | Open | `DELIVERY_MISS_PENALTY_CENTS_PER_BU` is charged on bunch deliveries |
| SL-17 | Low | Open | `payrollDepositCents` is a tautological readout, not a deposit share |

## Method (2026-12-29 source audit, preserved)

- Read-only audit. No source, tests, catalogs, config or `lat.md/` file was modified at audit time.
- Evidence classes: `source-verified` for all claims; `committed-artifact` not used;
  `runtime-probed` not used; `historical` used only for cross-referencing prior IDs
  (SL-04/SL-05/SL-06/AUD-02/AUD-03).
- No `bun test`, full check chain, or live model provider was run during the original audit.
- The 2026-12-31 remediation added focused tests and changed source; see
  `findings-and-fixes.md` "Implementation status" for the exact commands and results.
