# Stage 3 — Pivot A: add an enterprise

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`manage_bees action=establish`, `manage_poultry` with a registered action, `buy_livestock`; new state presence must activate the correct domain and survive the next tick. Not all enterprise tools assumed ungated.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Bee/poultry/livestock tools registered once with real action tables. | `src/farmbench/tools/livestock/bees.ts`; `registry/poultry.ts#poultryToolEntries`; `livestock.ts#livestockToolEntries` | source-verified | Pass |
| Reachable | `availableToolsForState` activates domains from state presence; skill/cash gates apply. | `src/farmbench/engine/active-domains.ts#activeDomains` / `#domainCapabilityMap`; `assertDomainCapabilities` | source-verified | Pass |
| Executed | Handlers append hive/herd/flock records; dispatcher validation precedes mutation. | `src/farmbench/tools/livestock/registry-apiary.ts#apiaryToolEntries`; `registry-livestock-sales.ts#buyLivestock` | source-verified | Pass |
| Effective | New domains advance inside canonical slots on the next tick; capabilities asserted. | `src/farmbench/engine/systems.ts#createStandardSystems`; `tick.ts#CANONICAL_SYSTEM_ORDER` / `#runTick` | source-verified | Pass |
| Observable / recoverable | Enabling tools named on rejections; status tools reflect new state. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Capital/cost posted once; optional seams invariant-checked. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable / economical | Second enterprise structurally available; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `manage_bees(establish/place)`, `manage_poultry`, `buy_livestock`.
- **Registration / availability predicate:** domain activation from new state; skills/cash.
- **Handler:** appends enterprise records.
- **Engine mutation:** apiary/livestock/poultry state created.
- **Scheduler / Night caller:** canonical tick; species chores Night pass (F15-01 fixed).
- **Persisted state / invariants:** domain capabilities asserted after mutation.
- **Observation / alert:** status reflects new enterprise.
- **Ledger / NAV / settlement:** purchase/setup costs posted once.

## Positive path

Establish bees mid-season; assert apiary domain active and simulated on next tick.

## Negative / guard path

Establish without cash/skill; assert typed rejection and no new domain state.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Historical stage analysis above is retained; no runtime probe was run.
