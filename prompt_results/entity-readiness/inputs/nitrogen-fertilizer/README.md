# Nitrogen fertilizer (`fertilizer-n`) — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/input-01-nitrogen-fertilizer.md`, re-derived from current source on 2026-12-29. Source-only pass: no harness test run, no live model provider, no dispatcher probe.

## Fixed persona parameters

| Parameter | Value |
|---|---|
| Seed | `1` (fixed; the reference-year fallback seed) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState` — starting lease `F-001`, 40 ac, two opening strip zones (`buildOpeningStripZonesForField`) and 1 m spatial grid |
| Horizon | 365-day crop year (4 phases/day: morning, afternoon, evening, night) |
| Entity | `fertilizer-n` (Nitrogen, 55 c/lb catalog price, nutrient basis N) |

## Overall verdict

**Implemented and verified (2027-01-01).**

All nine audit findings (F-N1..F-N9) are implemented and covered by the regression suite in `tests/unit/entity-readiness/inputs-nitrogen-fertilizer.test.ts` (16 tests, all pass). The default zoned (`realism_v1`) application path now consumes the full zone-acre inventory, posts the `fertilizer` expense once per zone, and settles the field-level crop effects (pH drift, barley protein program, P stratification, prescription marking). Expiry is produced from persisted delivery state, the inhibitor credit is a bought charge, a worn spreader scales the settled N, the application windows are published to reads with an N-sufficiency alert, and the capability refusal names a tool that can actually fix a missing machine. Economics remain a source-only statement: no fixed-seed 365-day profit run was executed in this pass.

### Original audit verdict (2026-12-29, superseded)

**Partially functional.**

- **Technical support: partial.** The identity, catalog, purchase, application, uptake, yield coupling, observation and invariant surfaces all exist and trace end to end in source. However, the default (`realism_v1`, zoned-field) application path under-consumes fertilizer inventory (`consumeFertilizer` falls back to 1 acre per zone — free N), skips the fertilizer expense posting, and skips synthetic-N pH drift. Fertilizer expiry is a dead state field with a caller-controlled fallback. Caller hints (`springPrecipMm`, `inhibitorUsed`) set the persisted retention factor at no cost.
- **Economic result: not evidenced.** No fixed-seed 365-day run was executed. No profitability, yield-gain or cost-recovery claim is made. Technical support and economics are reported separately per the prompt.

## Evidence classes

- **source-verified** — claim derived from the current `src/` and `lat.md/` tree in this pass (line numbers recorded).
- **committed-artifact** — claim derived from previously committed reports/artifacts (not used to establish current status).
- **runtime-probed** — not used in this pass; no probe was authorised or run.
- **historical** — used only for preserving a prior finding ID.

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| [F-N1](findings-and-fixes.md#f-n1-critical--zoned-whole-field-fertilizer-under-consumes-inventory) | Critical | Zoned whole-field fertilize under-consumes inventory (1-acre fallback per zone) |
| [F-N2](findings-and-fixes.md#f-n2-high--zoned-fertilize-never-posts-the-fertilizer-expense) | High | Zoned fertilize never posts the `fertilizer` expense / inventory credit |
| [F-N3](findings-and-fixes.md#f-n3-medium--synthetic-n-ph-drift-and-crop-side-effects-skipped-on-the-zoned-path) | Medium | Synthetic-N pH drift, protein, prescription marking and P-stratification skipped on zoned path |
| [F-N4](findings-and-fixes.md#f-n4-medium--expiry-has-no-state-producer-and-a-caller-controlled-block) | Medium | Expiry has no state producer; caller `expiredStock` still blocks |
| [F-N5](findings-and-fixes.md#f-n5-medium--caller-hints-set-the-persisted-retention-factor) | Medium | Caller `springPrecipMm`/`inhibitorUsed` set the persisted retention factor for free |
| [F-N6](findings-and-fixes.md#f-n6-medium--spreader-uniformity-actual-rate-is-recorded-but-not-settled) | Medium | Metered spreader actual rate is recorded but never applied |
| [F-N7](findings-and-fixes.md#f-n7-medium--top-dress-cutoff-and-fall-n-window-are-hidden-until-rejection) | Medium | Top-dress cutoff / fall-N window hidden from reads until rejection; no N alert |
| [F-N8](findings-and-fixes.md#f-n8-low--no_capable_equipment-leaves-a-proposed-order-and-wrong-enabling-tool) | Low | `NO_CAPABLE_EQUIPMENT` leaves a proposed order and names the wrong enabling tool |
| [F-N9](findings-and-fixes.md#f-n9-low--doc-drift-for-acidificationphdelta-location) | Low | `lat.md/crops.md` places `acidificationPhDelta` in the wrong handler |
| [F-N9](findings-and-fixes.md#f-n9-low--doc-drift-for-acidificationphdelta-location) | Low | `lat.md/crops.md` places `acidificationPhDelta` in the wrong handler |

## Report contents

- [stages.md](stages.md) — stage index and gate matrix
- [stage-1-identity-and-catalog.md](stage-1-identity-and-catalog.md)
- [stage-2-purchase-and-inventory.md](stage-2-purchase-and-inventory.md)
- [stage-3-application-mechanics.md](stage-3-application-mechanics.md)
- [stage-4-best-and-worst-use.md](stage-4-best-and-worst-use.md)
- [stage-5-enterprise-interaction.md](stage-5-enterprise-interaction.md)
- [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md)
- [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md)
- [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Scope guardrails

Single entity only: `fertilizer-n` and the soil/crop state its application changes (corn reference N 148 lb/ac, harvest removal 0.90 lb/bu). Crops, soil, weather and labour are audited only where this input's loop depends on them. Out-of-scope observations (e.g. the same 1-acre fallback in `consumeSpray`) are noted but not graded.
