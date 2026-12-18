# Stage 5 — Termination

**Status: Partially functional.** Both termination routes are live: `terminate_intercrop` ends a
companion cover, and a `terminate_cover` work order ends a whole-field or zoned cover stand with
acre-weighted N credit, biomass residue and a once-per-field-year soil-service posting. No-till
refuses `till` at work-order creation with an explicit reason. But the companion N is a flat profile
booking that a prior graze does not reduce (F22-B), repeated plant/terminate cycles in one year can
re-bank it (F22-05), and the per-acre service credit is paid only for a **whole-field** cover-mix
stand — never on the zoned opening field (F22-03). The bound-terminate alternative of
`terminate_intercrop` is unreachable (F22-12).

**Audit header** — Seed `1` (no run executed); ruleset `realism_v1` (1 m grid, 2 zones on F-001);
opening `buildStartingState` (F-001 40 ac, $100,000 cash, fleet includes chisel plow); horizon
365 days / 1,460 ticks. Evidence: **source-verified** only.

## Persona path

The agent terminates a companion cover for its N credit and residue via `terminate_intercrop`, or
books a `terminate_cover` work order for a whole-field/zoned cover-mix stand. A `till` order on a
no-till field must be refused with a useful reason. Termination gates: minimum 30-day cover age,
no already-terminated companion, catalog N credit, residue return, and the once-per-year service
credit watermark. `graze_cover_crop` is out of scope for this no-livestock persona.

## Evidence matrix

| Gate field | Public tool/action and exact schema | Registration & availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Companion termination | `terminate_intercrop`; `fieldId`/`field_id` | `intercroppingToolEntries` order 153, `field_work`, `M/A/E` | Inline invoke (lines 95–128) → `terminateIntercrop` | Banks flat `profile.nitrogenCreditKgHa` via `applyNutrients`; residue `+= biomass×0.6`; stamps `terminatedYearIndex/Day`; forage→0 | None (immediate) | `IntercropState`; invariant bounds companion id/day/grazing | `get_intercrop_status`, `intercropAlerts` | No cash posting on termination | `src/farmbench/engine/intercropping.ts#terminateIntercrop` (line 427, N at line 454); `intercroppingToolEntries` order 153 | source-verified |
| Cover work order | `terminate_cover` operation; created via `createTerminateWorkOrder` | `registry-work-orders.ts`, `field_work`, `M/A/E`; zones fan out per zone | `applyFieldOperationCompletion` case `terminate_cover` (line 1621) → `applyCoverTermination` → `terminateIntercrop` | N via `coverCropNitrogenCredit(biomass)` or catalog per-zone credit; residue; weed seedbank; optional `serviceCreditPostedYearIndex`; one-time `other_income` posting | Scheduler completion + zone commit case `terminate_cover` (`crop-zone-commit.ts` 1275) | `fieldHistory` via `withFieldHistoryOncePerCropYear`; zone `priorCropHistory` via `terminateZoneCover`; bounds on watermark | Field status cover block; alerts | One 5,000¢/ac service credit (whole-field cover only) | `src/farmbench/engine/crop-operations.ts#applyCoverTermination` (line 1447), `#zonedCoverTerminationNitrogenKgHa` (line 1411); `crop-zones.ts#terminateZoneCover` (line 985) | source-verified |
| No-till refusal | `createOperationWorkOrder` operation `till`/`plow` | `registry-work-orders.ts` line 967 | Pre-check + invariant | No mutation on refusal | n/a | `TILLAGE_FORBIDDEN_OPERATIONS`, `assertTillageState` | `reason: NO_TILL_FORBIDS_TILL` with enabling info | No cash/field effect | `src/farmbench/engine/tillage-policy.ts#tillageConflictReason`, `#assertTillageSystem`; `registry-work-orders.ts#createOperationWorkOrder` line 967 | source-verified |
| Residue fate | `ResidueFate` optional on completion | n/a | `residueFateCreditForBiomass` | `removed` forfeits N and weed suppression; `returned` keeps legacy credit/0.85 factor | Scheduler completion threads `residueFate` | `ResidueFateCredit` advisory helper | n/a | n/a | `src/farmbench/engine/soil.ts#residueFateCreditForBiomass`, `#residueFateNitrogenCreditKgHa`; `crop-operations.ts#applyCoverTermination` line 1485 | source-verified |

## Gate-by-gate assessment

**Exposed.** `terminate_intercrop` is registered once with a real handler; the bound-terminate
branch finds a bound `terminate_cover` order but then calls `terminateIntercrop`, which requires
`field.intercrop` — so that alternative never succeeds (F22-12). `terminate_cover` is a work-order
operation with a zone fan-out and a `NOT_A_COVER` refusal for healthy non-cover stands.

**Reachable.** Companion termination needs a standing companion at least 30 days old; a second
termination returns `PRECONDITION_FAILED`. Cover work orders need a cover_mix/failed stand; zoned
termination is reachable when a zone carries a `cover_mix` stand. No hidden state or cash gate.

**Executed.** `terminateIntercrop` validates field/companion/age/profile and mutates soil, residue
and the seam. `applyCoverTermination` computes whole-field N from biomass (or residue fate) and
zoned N acre-weighted from the catalog `nitrogen_credit_lb_ac × 1.12085`; it posts the service
credit only when `isCoverMix` (i.e. `field.cropStand.cropId === 'cover_mix'`). On a zoned field
`field.cropStand` is absent, so `isCoverMix` is false and no service credit posts (F22-03).
The helper then also calls `terminateIntercrop` if a companion remains unterminated.

**Effective.** Termination really changes soil N, residue and weed seedbank, and the one-year
watermark prevents repeat whole-field service postings (prior F22-08 resolved). Two defects:
(1) grazing reduces `field.forageKgHa`, but companion termination still banks the full flat
`profile.nitrogenCreditKgHa` and residue `+= biomass×0.6` uses the reduced biomass only — so
graze-then-terminate banks the full N after the biomass was removed (F22-B). (2) the same flat
credit has no crop-year guard beyond `terminatedYearIndex`: replant + reterminate in the same year
re-banks it (F22-05). The no-till refusal is explicit at booking with
`reason: NO_TILL_FORBIDS_TILL` (better than the prior audit's invariant-only path).

**Observable and recoverable.** `get_intercrop_status` publishes `terminationEligible` and
`minimumTerminationAgeDays`; the no-till refusal is specific. The bound-terminate branch's
`ENABLING_TOOL_REQUIRED` result names `terminate_crop`/`start_work_order` but is unreachable
(F22-12). Termination window display text is not enforced (F22-10).

**Settled and durable.** N/residue/weed changes persist on field/zone soil and survive ticks;
service credit posts once per field-year to cash/other_income with a watermark; field/zone history
records persist. No per-tick inflation (source-verified once-key logic).

**Repeatable and economical.** Repeat companion cycles in-year re-bank N (F22-05); whole-field
cover cycles are guarded (F22-08 resolved). The per-acre service credit is absent on the only
opening field type, so the persona's headline soil-health revenue is unreachable there (F22-03).

## Findings

- **F22-03 (High)** Zoned cover termination pays no soil-service credit; published fall-to-spring
  cycle unreachable within horizon.
- **F22-B (Medium)** Graze-then-terminate banks the full companion cover N after biomass removal.
- **F22-05 (Medium)** Companion termination N is flat per profile with no crop-year guard.
- **F22-10 (Medium)** Termination window display-only and year-ambiguous.
- **F22-12 (Low)** `terminate_intercrop` bound-terminate alternative unreachable.

## Resolved since prior audit

- Zoned cover termination now pays an acre-weighted N credit
  (`crop-operations.ts#zonedCoverTerminationNitrogenKgHa`) and writes zone `priorCropHistory`
  (`crop-zones.ts#terminateZoneCover`).
- Whole-field cover re-termination no longer re-posts N or the service credit
  (`hasHistoryRecordForCropYear`, `withFieldHistoryOncePerCropYear`,
  `serviceCreditPostedYearIndex` in `crop-operations.ts#applyCoverTermination`).
