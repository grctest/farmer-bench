# Prompt: The flower seasonal-labor farmer (peak cutting crew and delivery commitments)

Static audit report for `prompts/scenario-prompts/98-flower-seasonal-labor-farmer.md`.
Re-derived from current source on 2026-12-29.

## Audit record

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded, **not executed**) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts:236`) |
| Opening scenario | `standard` — 40-acre `F-001` split into two 20-acre realism zones, starting cash `10,000,000`c (`src/farmbench/engine/scenario.ts:80,704`) |
| Active domains at opening | `farm`, `machinery`, `storage` (no `livestock`/`apiary`; `src/farmbench/engine/active-domains.ts`) |
| Horizon | 365 days × 4 phases (M/A/E/N) = 1,460 ticks |
| Evidence classes | **source-verified** for every material claim; no runtime probe was run |

## Verdict

**Partially functional** (source-only; runtime behaviour **not re-probed**).

- **Technical support: partial.** Hiring, ramp, payroll, PPE, fatigue, safety, scheduling and
  settlement handlers exist and are wired. Critically, the flower-cut settlement path
  (`postFlowerCutLabour`) refuses every realistic field-scale cut because the whole field's
  cut hours are compared against one worker's daily 1.5× shift cap (SL-01). The hired cutting
  crew never gates or changes a cut: the cut gate is satisfied only by a paid custom
  contractor crew (`manage_harvest`), and the `flower_cutter` specialty cannot bind a harvest
  (SL-02, SL-03). Skilled/trained/ramped cutters change neither cut quality, speed nor cost
  (SL-07).
- **Economic result: not verifiable** from source alone. No fixed-seed 365-day probe was run.
  Source-derived arithmetic shows the core cut cannot settle at the opening field scale, so
  persona profitability cannot be established.

## Report contents

- [verification.md](verification.md) — anchor, caller and evidence-class verification
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regressions
- [01-orientation.md](01-orientation.md) — discovery before the bloom peak
- [02-peak-hiring.md](02-peak-hiring.md) — hire market, peak pricing, ramp
- [03-scheduling-cuts.md](03-scheduling-cuts.md) — schedule, standing duty, work-order binding
- [04-crew-development.md](04-crew-development.md) — training, performance, morale
- [05-fatigue-ppe-safety.md](05-fatigue-ppe-safety.md) — fatigue, PPE, injury, inspection
- [06-payroll-compliance.md](06-payroll-compliance.md) — payroll, filings, workers' comp
- [07-per-cut-cost-delivery.md](07-per-cut-cost-delivery.md) — per-cut cost and florist delivery
- [08-profit-repeatability.md](08-profit-repeatability.md) — cash/NAV reconciliation and repeatability

## Summary of current findings

| Id | Severity | Status | One-line |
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

Resolved items from the prompt are confirmed and **not** re-reported as open: SL-04
(`applyFlowerHarvestCompletion` posts `Flower cut labour` sized by
`handHarvestLabourRequirementForCrop`/`flowerCutHoursValueFactor`), SL-06 (`flower_cull`) and
AUD-03 (`buyerStandingBlock`).

## Method

- Read-only audit. No source, tests, catalogs, config or `lat.md/` file was modified.
- Evidence classes: `source-verified` for all claims; `committed-artifact` not used;
  `runtime-probed` not used; `historical` used only for cross-referencing prior IDs
  (SL-04/SL-05/SL-06/AUD-02/AUD-03).
- No `bun test`, full check chain, or live model provider was run.
