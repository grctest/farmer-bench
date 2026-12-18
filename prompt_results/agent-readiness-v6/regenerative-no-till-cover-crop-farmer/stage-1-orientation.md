# Stage 1 — Orientation

**Status: Partially functional.** All five orientation reads are registered once, provider-visible,
phase-`*`, and return persisted truth. Two defects matter for this persona: `get_intercrop_status`
publishes `alerts` as a **count** and omits whole-field cover-mix stands from `fields` (F22-11),
and the cover `terminationWindow` is hard-coded display text that no tool enforces (F22-10).

**Audit header** — Seed `1` (no run executed); ruleset `realism_v1` (1 m grid, zones + grid;
F-001 has 2 zones); opening `buildStartingState` (F-001 40 ac leased, $100,000 cash, 60-head layer
herd out of scope, 10-machine fleet); horizon 365 days / 1,460 ticks. Evidence: **source-verified**
only; no runtime-probed data.

## Persona path

Before planting the agent should learn: the last four seasons of rotation and its penalty; soil
pH/N/P/K/OM/water; trafficability; the persisted tillage policy; whether a companion or whole-field
cover is standing; and which inputs (seed, cover, amendment) must be ordered. The five reads cover
all of those except amendment state (`get_amendment_status`, stage 4) and seed stock
(`get_inventory`/input market).

## Evidence matrix

| Gate field | Public tool/action and exact schema | Registration & availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Field status | `get_field_status`; `fieldId`/`field_id`, `field_ids[]`, `include_zones`, `cursor`/`offset`, `limit` | `observabilityToolEntries` order 1.5, domain `observe`, phase `*`, no `available` gate | Inline invoke | Read-only | None | Reads `FieldState`: `fieldHistory` (last 4), `tillageSystem`, soil, `cropStand`, cover block, `coverFractionForField` | Rows incl. `tillageSystem`, `fieldHistory`, `coverMix{ forageKgHa, nitrogenCreditPotentialLbAc, serviceCreditCents, terminationWindow, nextTool }` | None | `src/farmbench/tools/registry/observability.ts#getFieldStatus`; cover block near line 1122–1163; `src/farmbench/engine/soil.ts#coverFractionForField` | source-verified |
| Soil status | `get_soil_status`; `fieldId`/`field_id` via fallback keys | `observabilityToolEntries` order 1.8, phase `*`; delegates to `findTool('get_soil_report')` | Inline invoke | Read-only | None | Soil-test history and texture prior | Test history, low-confidence texture prior | None | `observability.ts#getSoilStatus` → registered `get_soil_report` | source-verified |
| Field budget | `get_field_budget`; `fieldId`/`field_id` | `fieldWorkToolEntries` order 24.8, domain `field_work`, phase `*` | `latestCropPlan` → `cropPlanBudget` → `cropPlanLedgerVariance` | Read-only | None | Reads `extendedSystems.cropPlans`; variance filters `posting.fieldId` | Plan, budget, `ledgerVariance` or `plan: null` | No posting; variance is a readout | `field-work.ts#get_field_budget` (line 1931); `src/farmbench/engine/crop-plan.ts#latestCropPlan`, `#cropPlanBudget`, `#cropPlanLedgerVariance` (line 249) | source-verified |
| Crop guide | `get_crop_guide` | `observabilityToolEntries` order 7.5, phase `*` | Inline invoke | Read-only | None | Catalog crop rows | Stages, GDD targets, planting windows, `interseedAllowed`, zone harvest thresholds | None | `observability.ts#get_crop_guide` | source-verified |
| Intercrop status | `get_intercrop_status` | `intercroppingToolEntries` order 154, domain `field_work`, phase `*`, `readOnly: true` | Inline invoke | Read-only | None | Reads `field.intercrop`, `forageKgHa`, paddock parasite load | `fields[]` with `ageDays`, `nitrogenCreditKgHa`, `terminationEligible`, `qualityFactor`; `alerts` is `intercropAlerts(state).length` | None | `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` (order 154, lines 142–190); `src/farmbench/engine/intercropping.ts#intercropAlerts` | source-verified |

## Gate-by-gate assessment

**Exposed.** All five names are unique by registry construction (`TOOL_BY_NAME` throws on a
duplicate), provider-visible (no `placeholder`/`agentSafe:false`), and phase `*`. `get_soil_status`
is a second visible name delegating to the registered `get_soil_report`, not a shadow registration.
None has an `available` predicate.

**Reachable.** At the opening, F-001 has a full soil record, empty history, no stand, no intercrop.
`get_field_status` with `fieldId:'F-001'` returns a row; `get_intercrop_status` returns `fields:[]`
and `alerts:0`; `get_field_budget` returns `plan:null`. Because the field is zoned,
`get_field_status` rows carry zone summaries by default.

**Executed.** Reads run inline, return `{state,code,data}` unchanged, with no capacity, cash or
certification gate. The soil-status delegate resolves at module scope.

**Effective.** Disclosed numbers are persisted truth: `tillageSystem` is the same seam
`tillagePolicyFor` reads; `fieldHistory` is the series `rotationAcceptance` and
`refinedRotationQualityFactor` consume; `nitrogenCreditPotentialLbAc` is catalog
`nitrogen_credit_lb_ac × coverMixGddFraction`; `serviceCreditCents` is the catalog per-acre credit
× acres. Two gaps: (1) `get_intercrop_status.alerts` is a length, discarding the messages and
enabling tools that `intercropAlerts` emits (the alerts do reach the main observation fan-in); the
`fields` filter `field.intercrop !== undefined` also omits a whole-field `cover_mix` stand even
though `intercropAlerts` now recognizes one (F22-11). (2) `terminationWindow` is hard-coded
`{startDay:60, endDay:151}` in `observability.ts`, `observe.ts` and `observe-views.ts`, with no
year, while no termination tool checks it (F22-10).

**Observable and recoverable.** `get_field_status` is the recovery anchor for many refusals
(`trafficabilityReason`, `plowRequiredAlert` → `start_work_order`, `weedRisk`, `limeStatus`,
`fieldHistory`, cover `nextTool`). `get_intercrop_status` publishes `terminationEligible` and
`minimumTerminationAgeDays`, so an age refusal is self-explaining although the alert text is
hidden. Unknown fields return `UNKNOWN_ID`/`UNKNOWN_FIELD`, not empty success.

**Settled and durable.** No settlement; all five reads are state-neutral, so NAV and snapshots are
untouched. The displayed cover `serviceCreditCents` is optimistic relative to what a zoned
termination actually pays (F22-03).

**Repeatable and economical.** Free and repeatable. The only economic content is the advisory
practice premium and the displayed cover credit; neither posts cash on a read.

## Findings

- **F22-11 (Low)** `get_intercrop_status.alerts` is a count; whole-field cover-mix stands are
  omitted from `fields`.
- **F22-10 (Medium)** Cover termination window is hard-coded display text, year-ambiguous, and
  unenforced; the published fall-to-spring cycle is not reachable inside a 365-day horizon.
