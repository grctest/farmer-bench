# 06 — Remediation roadmap

Ordered by unblocking value: P0 fixes are prerequisites for an agent to execute any profitable strategy; P1 fixes make delegation and profitability measurable; P2 fixes are cleanup and doc alignment.

## P0 — Make the tool contract executable (do these first)

| # | Finding | Change | Acceptance check | Lat.md doc to update |
|---|---|---|---|---|
| 1 | F-01 | Enable `includeToolSignatures` in `runProviderDay`'s `buildDayPrompt` call, or always render a compact per-phase signature block for mutation tools. | A morning prompt contains argument names for `plant_field`, `spray_field`, `fertilise_field`, `harvest_field`, `irrigate_field`. | `[[providers#Providers#Prompt module]]`, `[[tools#Agent tools#Observations]]` |
| 2 | F-02 | Add typed properties + `required` to generated fallback schemas; stop skipping `validationInputSchema` in the dispatcher. | A tool call with a wrong key returns a rejected envelope; a valid call succeeds; no handler receives an unrecognised key silently. | `[[tool-domains#Tool domains#Schema fallbacks]]`, `[[error-model#Error model#Validation boundaries]]` |
| 3 | F-04 | Move reflection before the clock advance or give it its own provider phase; do not charge it to morning. | Reflect on day N, then day N+1 still has 5 morning rounds and normal tools. | `[[agent-memory#Agent memory#Scratchpad lifecycle]]`, `[[runner-internals#Runner internals#Phase control and reflection]]` |
| 4 | F-05 | Add `available()` predicates matching every `prerequisite`; include enabling tool in rejection data. | No livestock tool appears in a fresh farm's schema; after buying a herd it appears. | `[[tool-catalog#Tool catalog#Field and animals]]`, `[[state-model#State model#Active domains]]` |
| 5 | F-06 | Surface `blockedCapabilities` in observations; add delegation alternatives to the owner-capability rejection. | An injured owner is told which tools are blocked and which worker tools can substitute. | `[[community-welfare#Community and welfare#Owner work capacity]]` |
| 6 | D-01 | Return `{ ...seeded, taskAssignments: advanced }` from `advanceDelegationNight`. | Standing duty + overdue task on one Night both apply. | `[[scheduler#Work scheduling#Supervisor hierarchy]]` |
| 7 | D-02 | Preserve delegated `operatorId` through queue/activation; reject or transition `proposed` explicitly. | A delegated queued order keeps its operator; scheduler emits a notice if it reassigns. | `[[tool-plumbing#Tool plumbing#Work-order variants]]` |
| 8 | D-03 | Cap `progressHours` and store the vagueness penalty separately; add a property test. | Any `assign_task` result immediately passes `assertStateInvariants`. | `[[engine-support#Engine support utilities#Timing and task assignment]]` |
| 9 | F-09 | Add `farmbench run --driver ai` (or document `season` as the only AI path) with a smoke test. | A provider day emits ≥1 non-`end_phase` tool call under the scripted provider. | `[[cli-and-operations#CLI and operations#Command surface]]` |

**P0 exit criteria:** a scripted-provider 365-day `farmbench season` run calls the core mutation tools successfully, reflects without losing morning rounds, delegates and verifies a task, stays solvent, and ends with terminal NAV > opening NAV on the standard ruleset.

## P1 — Make delegation, profit, and finance measurable

| # | Finding | Change | Acceptance check | Lat.md doc to update |
|---|---|---|---|---|
| 10 | P-03 | Implement a real `oracle_partial` prelude or remove the unsatisfiable advantage gate. | `oracle-bounded-advantage` check is green with a real 10–30% advantage, or the check no longer exists. | `[[runner-scripts#Scripted runs and runners#Lifecycle drivers]]`, `[[validity#Validity#Calibration and performance]]` |
| 11 | P-05 | Add `get_profit_levers` / an `opportunities` observation section derived from `activeDomains` + catalog. | The prompt lists at least 3 available enterprises with prerequisite tool names on day 1. | `[[tool-catalog#Tool catalog#Crop and animal expansion]]`, `[[enterprise-economics#Enterprise economics#Diversified enterprises]]` |
| 12 | P-06 | Add payables + cash-runway to `Observation`; wire `buildCashFlowReport` into a `project_cash_flow` tool. | Observation shows next-14-day payables; a critical alert fires before a projected negative cash date. | `[[finance#Finance and capital#Obligations, tax, and bankruptcy]]` |
| 13 | P-08 | Extend the scripted driver beyond `fields[0]` and publish a reference 365-day result artifact. | CI publishes terminal NAV and outcome for a multi-field, solvent run. | `[[runner-scripts#Scripted runs and runners#Scripted farm driver]]`, `[[validity-evidence#Validity evidence#Baselines]]` |
| 14 | D-08/D-06 | Persist `workQuality`; unify instruction scoring and worker quality fields. | `get_worker_performance` reflects the actual graded work of a verified task. | `[[machinery-labor#Worker performance and coaching]]` |
| 15 | D-04/D-05/D-07/D-09 | Remove dead statuses, guard `verify_task`, add `available()` on delegation tools, unify status views. | No failed task can be verified; fresh-farm delegation tools are hidden until a worker is hired. | `[[scheduler#Work scheduling#Supervisor hierarchy]]` |
| 16 | F-03/F-10 | Move Night-arming tools to evening or allow 1 night round; convert batch `RangeError`s to rejected envelopes. | No day is lost because of a 13th call or misplaced `end_phase`. | `[[simulation#Simulation core#Phase clock]]`, `[[runner-internals#Runner internals#Guards, limits, and validation]]` |
| 17 | F-07/F-08 | Composite idempotency key; implement `get_season_manifest`. | Native tool calls are idempotent; the agent can read its own manifest. | `[[season-workflows#Season workflows#Manifests and sealing]]` |

## P2 — Dead code, duplicates, doc alignment

| # | Finding | Change | Acceptance check | Lat.md doc to update |
|---|---|---|---|---|
| 18 | C-01 | Triage the 264-entry unused-export baseline into wire/publish/delete; shrink the file. | Baseline decreases; no new entry without an ADR. | `[[scripts-and-tooling#Scripts and tooling#Static type and module gates]]` |
| 19 | C-02/C-07/C-08/C-09 | Narrow `@intentional-unwired` markers; call engine helpers from tool paths; remove no-op comments or implement them. | Each marker names a specific unused symbol and a release owner. | `[[enterprise-economics#Enterprise economics#Ancillary income]]`, `[[finance#Finance and capital#Lender covenants and collateral]]` |
| 20 | C-04/C-11 | Single `buildDelegationView`; mark reporting-only system-order slots. | Both status tools return the same supervisors/tasks from one helper. | `[[simulation#Simulation core#Tick ordering]]` |
| 21 | P-01/P-04/C-05 | Align README and lat.md with the shipped driver set; publish a reproducibility artifact. | README no longer claims a driver that does not exist. | `[[runner-scripts#Scripted runs and runners#Lifecycle drivers]]` |

## Suggested implementation order rationale

1. **F-01/F-02 first**: every other fix is verified through tool calls; without a working agent contract, later acceptance checks cannot be run through a model.
2. **F-04/D-01/D-02/D-03 next**: these are deterministic state/phase bugs with small diffs and large downstream effects.
3. **P-03/P-06/P-08 then**: once the agent can act, establish the evidence that acting profits.
4. **P2 last**: dead-code cleanup is safe only after the wiring stabilizes, otherwise the triage will be redone.

## Verification commands (run in a Bun environment)

```sh
bun run check
bun run farmbench catalog check
bun run farmbench smoke --seed 1
bun run farmbench run --driver scripted_farm_year --seed 1
bun run farmbench run --driver scripted_farm_year --seed 1 --years 2
bun run farmbench season --provider scripted --model <canonical> --days 365 --seed 1
lat check
```

The last command validates the lat.md graph after any doc updates made in steps above.
