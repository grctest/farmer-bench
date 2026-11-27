# Verification — `potato` audit

## Scope and method compliance

- Read all non-test `lat.md/*.md` files (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treated `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the current map; did not use `plans/` or `deferred/` for status.
- Persona fixed before source work: seed **1001**, ruleset `standard`, canonical standard opening, horizon 365 days / 1 crop year (second season analytical only). Seed 1001 is an audit frame, **not** a published profitable seed and **not** a runtime result.
- Source-first: findings were formed from current `src/`; prior audits were not consulted for status. Used direct reads/grep; `lat locate`/semantic search was not required because direct reads succeeded.
- Did **not** run `bun test`, the full check chain, any dispatcher probe, or a live provider. No source, test, catalog, config or `lat.md/` file was modified. No sibling folder was touched.

## Evidence classes used

| Class | Meaning | Used for |
|---|---|---|
| source-verified | Current `src/` wiring read directly | All handlers, callers, gates, settlements, invariants |
| committed-artifact | Dated catalog/JSON/reference values | `potato.json`, `grain-handling.json`, `equipment.json`, `markets.json`, seed/variety tables, reference baseline |
| historical | Prior audit IDs/probes only | None relied on for status |
| runtime-probed | Fixed-seed dispatcher execution | **None** — no probe authorized |

No material claim asserts runtime success from source-only evidence. Where arithmetic establishes a defect (e.g., double Night shrink, early-harvest delay clamped to zero, absent potato programme row), it is a source-verified defect, not a run outcome.

## Seven-gate coverage

| Stage | Exposed | Reachable | Executed | Effective | Observable+recoverable | Settled+durable | Repeatable+economical |
|---|---|---|---|---|---|---|---|
| 1 Identity | PASS | PASS | PASS | PARTIAL | PARTIAL | n/a | PASS |
| 2 Site/soil | PASS | PASS | PASS | PARTIAL | PARTIAL | PASS | PARTIAL |
| 3 Nutrition | PASS | PASS | PASS | PARTIAL | PARTIAL | PASS | PASS |
| 4 Weather | PASS | PASS | PASS | PARTIAL | PARTIAL | PASS | PARTIAL |
| 5 Management | PASS | PASS | PASS | PARTIAL | PASS | PASS | PASS |
| 6 Planting | PASS | PASS | PASS | PARTIAL | PASS | PASS | PARTIAL |
| 7 Growth | PASS | PASS | PASS | PASS | PARTIAL | PASS | PASS |
| 8 Harvest timing | PASS | PASS | PASS | PARTIAL | PARTIAL | PASS | PASS |
| 9 Harvest/grade | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| 10 Sale economics | PASS | PASS | PASS | PASS | PASS | PASS | PARTIAL |
| 11 Storage | PASS | PASS | PASS | PARTIAL | PARTIAL | FAIL | PARTIAL |
| 12 Unsellable | PASS | PASS | PASS | PASS | PASS | PASS | PARTIAL |
| 13 Profit/repeat | PASS | PASS | PASS | PASS | PASS | PASS | PARTIAL |

A helper, constant, state field or notice without a live caller was not counted as a loop: `nitrogenStressFactor` (F-09), `SPECIALTY_PROGRAMME_TERMS` potato row absence (F-01), PVY/blackleg (F-04), calibrated/replant potato entries (F-06) and cellar conditions (F-03) are recorded as gaps.

## Plumbing trace verified

`TOOL_REGISTRY` (`tools/registry.ts:380`, uniqueness asserted `:432-441`) → `providerVisibleTools:520` / `exportToolSchemas:586` → `availableToolsForState:498` (phase + `available` + `prerequisite` + livestock-only) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:276`) → `invokeTool` (`runner/dispatcher.ts:798`, `invokeToolCore:881`, `invokeBatch:1557`) → handlers → engine mutations (`engine/crop-completion.ts#applyCropWorkOrderCompletion:1397`, `engine/agronomy.ts#createAgronomySystem:629`, `engine/market-system.ts#createMarketSystem`, `engine/crop-quality.ts`, `engine/storage-logistics.ts`) → scheduler/Night (`engine/tick.ts#runTick:80`, `CANONICAL_SYSTEM_ORDER:26-42`, `scheduler/index.ts`, `labor-system.ts#runNightDomainPasses:583`) → observation (`engine/observe.ts#buildObservation:1669`, `tools/registry/observability.ts`) → ledger/scoring (`engine/ledger.ts#postLedgerEntry:132`, `engine/scoring.ts#scoreFarmRun:813`) → invariants (`engine/state/invariants.ts#assertStateInvariants:89`). Duplicate registrations: none found (registry throws on duplicates). Caller-controlled economics: rejected at `sell_spot` (`CALLER_PRICING_IGNORED`) and specialty settlement (price marks ignored); `settledLotPriceCents` caps payable at the graded quote. Units/integers: `harvestToInventory` rounds to safe integers. Phase/horizon: day-140 final planting and 0.7 void are live; 365-day horizon in `core/calendar.ts`. Tick persistence: `runTick` asserts invariants each tick.

## Explicit non-claims

- No fixed-seed potato dispatcher run was executed; no runtime success, transaction id, NAV value or profitability figure is claimed.
- The published scripted reference is a deterministic regression driver with no potato-specific path; its seed-3 profitability does not establish potato economics.
- Source arithmetic here proves defects/impossibilities only (double shrink, zero early-harvest penalty, absent potato specialty programme/PVY-blackleg/cellar state, ungated planter scope).
- Committed catalog values are dated artifacts, not proof that today's source behaves identically at runtime.

## Deliverable checklist

- [x] `README.md` index with verdicts, persona and stage links
- [x] 13 stage docs (`stage-01` … `stage-13`), each with evidence matrix + full trace (tool/schema, registration/availability, handler, engine mutation, scheduler/Night, persisted state+invariants, observation/alert, ledger/NAV, exact file:line symbols, evidence class)
- [x] `findings-and-fixes.md`: 1 Critical / 3 High / 5 Medium / 2 Low, each with exact fix + positive and negative regression scenarios
- [x] `verification.md`: gate coverage, evidence classes, plumbing verification, non-claims
- [x] No source/tests/catalog/config/lat.md modifications; no sibling folders touched; no runtime probe
