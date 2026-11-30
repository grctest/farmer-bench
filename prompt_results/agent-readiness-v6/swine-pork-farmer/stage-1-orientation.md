# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · `herd` detail · default opening · 365 days (1460 ticks). Evidence **source-verified** unless labelled otherwise; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`get_herd_status`, `get_processor_queue`, `manage_markets action=weight` plus the real `enable`/`calendar`/`bid` actions, care-due observations and processing-slot notices.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Named read tools registered once; `manage_markets` advertises `enable`, `calendar`, `bid`, `weight`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | source-verified | Pass |
| Reachable | Read tools phase `'*'` and provider-visible; processor queue gated on active processing/herd domains. | `registry.ts#availableToolsForState` / `#providerVisibleTools` | source-verified | Pass |
| Executed | Handlers project persisted state through the canonical dispatcher path. | `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified | Pass |
| Effective | Care-due and processor-slot views derive from persisted herd/processing records, not caller labels. | `src/farmbench/engine/care.ts#careStatus` | source-verified | Pass |
| Observable / recoverable | Notices name registered enabling tools; enabling-tool integrity checked at registry build. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Read-only; no cash, inventory or ledger effect. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Pass |
| Repeatable / economical | Read-only and repeatable; economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `get_herd_status`, `get_processor_queue`, `manage_markets(action=weight|enable|calendar|bid)`, `get_observation`; schemas exported via `exportToolSchemas`.
- **Registration / availability predicate:** one entry per name in `TOOL_REGISTRY`; reads available across phases; `availableToolsForState` filters by active domains.
- **Handler:** market/observation handlers read current state; no mutation.
- **Engine mutation:** none.
- **Scheduler / Night caller:** none (read-only projection).
- **Persisted state / invariants:** observation rebuilt each round from persisted state; invariants asserted after mutations elsewhere.
- **Observation / alert:** care-due, processing-slot and weight-opportunity notices with enabling tools.
- **Ledger / NAV / settlement:** none; NAV exposed by a separate read tool.

## Positive path

An agent with a swine herd sees care-due reasons, processor queue and weight opportunities before committing feed or sale actions.

## Negative / guard path

Notices reference only registered tools; a missing herd yields an empty projection, not a fabricated one.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`. No dispatcher, test, check chain, CLI or live provider run; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
