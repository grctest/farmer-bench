# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`get_fish_pond_status`, `get_observation`, `get_profit_levers`, `get_enterprise_status`; whether pond tools/domain are discoverable before construction. Generic enterprise status must not be treated as a pond catalogue if it omits pond rows.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All seven pond tools registered once in `crop-animal-expansion.ts`; read tools provider-visible. | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`; `registry.ts#TOOL_REGISTRY` | source-verified | Pass |
| Reachable | Reads available across phases; pond status reads from optional aquaculture seam without requiring construction. | `registry.ts#availableToolsForState` / `#providerVisibleTools` | source-verified | Pass |
| Executed | Read handlers project persisted pond state through dispatcher validation. | `src/farmbench/runner/dispatcher.ts#invokeTool`; `tool-validation.ts#validateToolArgs` | source-verified | Pass |
| Effective | `fishPondStatus` derives growth days, season state and catalog-backed price from persisted pond records. | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` | source-verified | Pass |
| Observable / recoverable | Status names the next enabling tool (`stock_fish_pond`, `harvest_fish_pond`); notices include `expiresAtTick`. | `src/farmbench/engine/observe.ts#buildObservation`; `observe-alerts.ts` | source-verified | Pass |
| Settled / durable | Read-only. | README.md | committed-artifact | Pass |
| Repeatable / economical | Read-only; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `get_fish_pond_status`, `get_observation`, `get_profit_levers`, `get_enterprise_status`.
- **Registration / availability predicate:** one registration each; pond domain is optional and activated by pond presence via `activeDomains`.
- **Handler:** status/observation handlers read `extendedSystems.aquaculture.ponds`.
- **Engine mutation:** none.
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** `assertExpansionState` validates optional pond seam after mutations.
- **Observation / alert:** pond notices with enabling tools.
- **Ledger / NAV / settlement:** structure valuation via NAV reads only.

## Positive path

Before building, an agent can read pond status (empty), profit levers and enterprise status; the pond tool group is visible.

## Negative / guard path

Reading pond status with no pond returns an empty projection, not a fabricated pond; generic enterprise status omits pond rows as documented.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/animal-enterprises.ts#sellFish`, `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`. Historical stage analysis above is retained; no runtime probe was run.
