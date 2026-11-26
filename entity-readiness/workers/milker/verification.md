# Verification — milker specialty audit

## Contract compliance

| Requirement | Status |
|---|---|
| Read all non-test `lat.md/*.md` (excluding `tests/**`, `.cache/**`) plus root `README.md`, `CHANGELOG.md` | Done. Read: `agent-readiness`, `remediation-state`, `code-quality-improvements`, `tool-catalog`, `tool-plumbing`, `tools`, `navigation`, `machinery-labor`, `livestock`, `livestock-systems`, `nutrient-herd-detail`, `core-primitives`, `state-model`, `invariants`, `scheduler`, `simulation`, `finance`, `finance-night`, `scoring`, `compliance-trade`, `community-welfare`, `tool-domains`. |
| Current map = the seven named docs; `plans/`/`deferred/` not used for status | Done. `plans/` was not read. |
| Source-first: findings formed from `src/` before prior audits | Done. All MK findings were derived from current source; `entity-readiness/animals/dairy-cow` was read only afterward for ID/probe cross-reference (historical). |
| `lat search` / `lat locate` | `lat` CLI absent from PATH; Lat MCP `lat_search` returned no results (no semantic index/key). Used direct reads, as the prompt permits. |
| No `bun test`, no full check chain, no live providers, no dispatcher probes | Honored. Runtime is **not re-probed**. |
| Do not modify source/tests/catalogs/config/lat.md; do not touch sibling folders | Honored. Only `entity-readiness/workers/milker/` was written. |
| Workers strictly working capacity; home/family/housing/off-duty out of scope | Honored. `LabourState`/`WorkerState` off-duty fields (`timeOffDays`, `housing`, `familyObligationOwnerHours`) were observed but not treated as a milker loop. |

## Evidence classification applied

- **source-verified** — every stage claim and every finding; exact `file:line` symbols are listed in each stage doc and in `findings-and-fixes.md`.
- **committed-artifact** — `README.md:3-5,44-48`, `CHANGELOG.md:3-9` (scripted crop-and-layer reference, seeds 1–3, standard, canonical opening, 365 days). Dated evidence only; not proof of today's runtime.
- **historical** — `entity-readiness/animals/dairy-cow/findings-and-fixes.md` (DC-02/DC-03/DC-12) and `agent-readiness-v*` dairy folders; consulted after derivation, never used to assert current status.
- **runtime-probed** — none.

## Trace closure (TOOL_REGISTRY → invariants)

| Link | Verified at |
|---|---|
| `TOOL_REGISTRY` assembly + duplicate-name guard | `tools/registry.ts:380,432-441` |
| `providerVisibleTools` / `exportToolSchemas` / `toolViewFor` | `tools/registry.ts:520,586,539` |
| `availableToolsForState` + `isToolAvailableInPhase` | `tools/registry.ts:498`, `tools/registry-types.ts:118` |
| `validateToolArgs` / `normalizeToolArgKeys` / `TOOL_ARG_ALIASES` | `runner/tool-validation.ts:39`, `tools/registry-types.ts:276,206` |
| `invokeTool` / `invokeToolCore` / `createSession` | `runner/dispatcher.ts:798,881,355` |
| `manage_workforce` handler + `setWorkerSpecialty` + skill floor | `tools/registry/workforce.ts:30,127-148`, `engine/workforce.ts:505-523` |
| `collectLivestock` parlor gate + quality/withdrawal gates | `tools/livestock/registry-livestock.ts:725-893` |
| `workerSkillFactor` callers | `engine/crop-completion.ts:1147`, `tools/registry/labor.ts:851` (none in milk) |
| `workerAvailable` callers | `engine/scheduler/index.ts:262,1172` (none in milk) |
| `noShowProbFor` callers | `engine/workforce.ts:327`, `engine/task-assignments.ts:766` (none in milk) |
| `SPECIALTY_FOR_OPERATION` / `WORK_ORDER_OPERATIONS` | `engine/scheduler/index.ts:209-228`, `engine/scheduler/work-orders.ts:16-39` (no milking op) |
| `TASK_KIND_SPECS` / `SPECIALTY_TASK_REQUIREMENTS` / `CARE_TASKS` | `engine/task-assignments.ts:40-127,404-413`, `engine/care.ts:19-31` (no milker/milking) |
| `rollInjury` / `settleWorkerPay` / night passes | `engine/labor-system.ts:110-167,865-869,582-614,623-1096`, `engine/labor.ts:125-167` |
| `runTick` / `assertStateInvariants` / specialty invariant | `engine/tick.ts:26,80`, `engine/state/invariants.ts:89`, `engine/state/invariants-extra.ts:1130-1133` |
| `buildObservation` / readiness & dairy views | `engine/observe.ts:1669,190-208,321-336`, `engine/observe-views.ts:1849,1917-1937,2038`, `engine/observe-alerts.ts:998-1070` |
| `postLedgerEntry` / `scoreFarmRun` | `engine/ledger.ts:132`, `engine/scoring.ts:813` |
| `capacityResourcesForState` | `engine/scheduler/capacity.ts:80-110` |

## Checked callers, rollback and duplicate registrations

- **Duplicate registrations:** `TOOL_BY_NAME` throws on duplicate names (`registry.ts:432-441`); `manage_workforce` appears once (`workforce.ts:30`), `manage_livestock` once (`livestock.ts:8-22`), `manage_dairy` once (`animal-care.ts:1230-1236`), `pay_payroll`/`set_workers_comp` once each (`labor-payroll.ts:14,174`).
- **Schema parity:** `manage_workforce` hand-written description plus closed fallback keys explicitly include `specialty`, `certification`, `cert`, `assignees`, `intervalDays`, `dutyId`, `limitCents`, `worker_id`/`workerId`, `herd_id`/`herdId`, `verb` (`input-schema-fallbacks.json` + `COMMON_TOOL_ARG_KEYS` at `input-schema-fallbacks.ts:422-571`). No schema gap on the assignment path.
- **Caller-controlled economics:** caller `tankTempC` is echoed in `ignoredArgs` (`registry-livestock.ts:827-830,994-999`); sale prices are engine-derived (`REJECTED_PRICE_ARG_KEYS`, `input-schema-fallbacks.ts:18-39`). No caller-controlled price found on the milk path.
- **Units/integers:** money uses safe-integer cents (`core/money.ts`), milk yield uses kg with published lb/kg conversion (`dairy-operations.ts:20-21,59-64`); `milkingsPerDay` restricted to 2|3 (`registry-livestock-husbandry.ts:916-922`); `missedMilkings` integer-clamped (`livestock-tick.ts:688`).
- **ID uniqueness:** lot ids include year/day/phase/posting count (`registry-livestock.ts:916`); notice ids deduplicated by `uniqueNoticeId` (`core/ids.ts`); worker seam upsert is by `workerId` (`task-assignments.ts:587-602`).
- **Phase/horizon:** all relevant tools are M/A/E; Night passes are non-interactive; 365-day horizon from `core/calendar.ts`. No milking event lies outside the horizon.
- **Tick persistence:** specialty seam, worker fatigue/pay, herd cadence/tank/SCC/mastitis/missedMilkings, inventory lots and ledger are all persisted in `FarmState` and validated on every tick and snapshot read.
- **Rollback/rejection:** blocked collect decrements product units only and posts no lot (`registry-livestock.ts:845-857`); no money mint observed on any rejection path.

## Gate summary

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| 1 | Pass | Pass | Partial | Fail | Fail | Pass | Partial |
| 2 | Pass | Pass | Partial | Fail | Partial | Pass | Partial |
| 3 | Pass | Pass | Pass | Partial | Pass | Pass | Partial |
| 4 | Pass | Pass | Partial | Partial | Pass | Partial | Fail |
| 5 | Pass | Pass | Partial | Fail | Pass | Partial | Partial |
| 6 | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 7 | Pass | Pass | Pass | Partial | Partial | Pass | Partial |
| 8 | Pass | Pass | Pass | Partial | Pass | Pass | Partial |
| 9 | Pass | Pass | Pass | Partial | Partial | Pass | Partial |
| 10 | Pass | Pass | Partial | Partial | Partial | Pass | Partial |
| 11 | Pass | Pass | Pass | Partial | Partial | Pass | Partial |
| 12 | Pass | Pass | Pass | Pass | Partial | Pass | Not verifiable |

## Lat validation

`lat check` was invoked via the Lat validation tool after writing this audit. It returned **`Check failed`** with no itemized diagnostics exposed by the tool. This audit did not edit `lat.md/`, source, tests, catalogs or config; the deliverables live outside the Lat graph (`entity-readiness/workers/milker/`). Concurrent agents are writing temporary source artifacts in `src/farmbench/engine/` (e.g. `agronomy.ts.new`, `enabling-tool-integrity.ts.wtmp`, `machinery-system.ts.probe`, `soil.ts.liv-rio-tmp`, `livestock-value.ts.liv-rio-tmp`) during this session, which is the likely source of a graph/symbol validation failure unrelated to this audit. No `lat.md/` change was attempted to "fix" that failure.

## Limitations

- No dispatcher probe, no `bun test`, no live provider: no runtime success is claimed anywhere.
- Economic verdict is **Not verifiable** because the committed reference is a crop-and-layer script and there is no milker-specific fixed-seed driver or counterfactual; generic reference profitability cannot be attributed to the milker specialty.
- Second-season persistence of specialty/skill/herd-health is structurally source-verified (fields are in persisted state) but was not executed.
- Source-only arithmetic here establishes a dead capability and missing cost binding; it does not establish that any dispatcher path succeeds or that any season is profitable.
