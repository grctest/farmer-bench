# 16 - The risk-first / insurance-and-survival farmer

Audit of one narrow strategy on the FarmBench public tool surface: a defensive farmer who
survives shocks by buying crop and non-crop insurance, filing losses and appeals on time,
using disaster aid and emergency playbooks, managing upkeep and debt, and keeping the
payable wall paid over a full 365-day season.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (probe convention only; no dispatcher probe was executed) |
| Ruleset | `realism_v1` (the sole ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`) |
| Opening context | 40 leased acres on `F-001`, 10,000,000 starting cash cents (`src/farmbench/engine/scenario.ts` `STARTING_CASH_CENTS`, `F-001`) |
| Probe status | Source-only. No tests, full check chain, dispatcher probe or live model provider was run. |

Evidence labels used in every document:

- **source-verified** - read directly from current source in this audit.
- **committed-artifact** - read from a committed artifact (none was used as proof here).
- **runtime-probed** - produced by an executed run (none in this audit).
- **historical** - carried from an earlier audit as a lead only, never as current status.

Source-derived arithmetic can prove an impossibility or a mint, but it cannot prove that a
dispatcher path succeeds at runtime. Runtime behavior is therefore marked **not re-probed**
throughout.

## Verdict

**Partially functional.**

- **Technical support:** the seven-stage loop is mostly wired end to end - programs, FSA,
  disaster aid, incidents, non-crop and crop insurance all have registered tools, real
  handlers, Night settlement and persisted dedupe keys. But the crop-insurance claim path
  has a season-long coverage-void trap, the appeal recovery path cannot be reached inside a
  365-day attempt, and several settlement inputs remain caller-controlled.
- **Economic result:** not established. No runtime attempt was made. Source-derived
  arithmetic shows the risk-management products can dominate every other strategy
  (prevented planting alone pays many times its premium), and several mints make a
  defensive farm's economics meaningless until fixed. A careful farmer can plausibly
  survive on the wired paths, but this audit cannot claim profitability or even a fair
  defensive challenge.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works, with a hidden filing deadline |
| 2 Coverage | [stage-2-coverage.md](stage-2-coverage.md) | partially functional |
| 3 Prevention and obligations | [stage-3-prevention-and-obligations.md](stage-3-prevention-and-obligations.md) | works |
| 4 Incident response | [stage-4-incident-response.md](stage-4-incident-response.md) | partially functional |
| 5 Claims and aid | [stage-5-claims-and-aid.md](stage-5-claims-and-aid.md) | partially functional |
| 6 Settlement and solvency | [stage-6-settlement-and-solvency.md](stage-6-settlement-and-solvency.md) | partially functional |
| 7 Outcome and repeatability | [stage-7-outcome-and-repeatability.md](stage-7-outcome-and-repeatability.md) | partially functional |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - Verification: [verification.md](verification.md)

## Findings at a glance

| ID | Severity | Summary |
|---|---|---|
| F16-03 | Critical | Prevented-planting indemnity is unbounded by real farm size: `insuredAcres` and filed acreage are caller-controlled. |
| F16-04 | Critical | Every crop policy on a crop settles a full indemnity from the same farm-level yield; policies multiply the payout. |
| F16-05 | Critical | Prevented planting pays in full and the same acres can then be planted and harvested. |
| F16-06 | High | Non-crop insurance pays per contained incident with no annual aggregate and no incident-status check. |
| F16-07 | High | The `insurance_sales_closing` compliance filing is due day 15 while enrollment is advertised through day 74; late enrollment silently voids all crop indemnity. |
| F16-08 | High | The crop-insurance appeal path cannot complete in a 365-day attempt: denials only exist after the final Night. |
| F16-09 | Medium | Crop-loss notice timeliness is anchored to a caller-supplied `lossDay`, not recorded loss evidence. |
| F16-10 | Medium | A total loss with no standing stand or harvest log settles zero and is labelled fraud; a legitimate prevented-planting year is also labelled fraud. |
| F16-11 | Medium | Disaster prerequisites accept any policy record, including a cancelled or zero-acre one. |
| F16-12 | Medium | `replant_squeeze.replant_field` replants without requiring or consuming replacement seed. |
| F16-13 | Low | RMA producer premiums have the subsidy applied a second time at billing. |
| F16-14 | Low | Incident alerts publish a day-of-year deadline that ignores the year. |
| F16-15 | Low | `arm_disaster_campaign` stages any catalog event for free despite promising a retainer. |
| F16-16 | Low | `get_insurance_status` says APH is always a profile constant and always publishes an empty history. |
| F16-17 | Low | `apply_grant` disaster branch skips the shared recovery cap when no `eventId` is supplied. |

## Method and limits

- Read all non-test Markdown directly under `lat.md/`, plus root `README.md` and
  `CHANGELOG.md`, then worked source-first from `TOOL_REGISTRY` through
  `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`,
  `validateToolArgs`/`normalizeToolArgKeys` and `invokeTool` into handlers, engine
  mutation, Night callers, observation, ledger/NAV and invariants.
- `plans/` and `deferred/` were not read. Prior audit reports were consulted only as
  leads (the non-crop insurance audit at
  `prompt_results/agent-sales-readiness-v2/noncrop-insurance-claim-farmer/`, labelled
  **historical**).
- No source, test, catalog, configuration or `lat.md/` file was modified.
- No test, check chain, dispatcher probe or live provider was run, per operator
  constraints, so every runtime gate is **not re-probed**.
