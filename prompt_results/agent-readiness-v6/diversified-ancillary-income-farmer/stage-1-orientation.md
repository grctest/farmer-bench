# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_power_status`, `get_profit_levers`; verify offerings, sites/digesters, policy prerequisites, capital needs and decommissioning liabilities.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All six reads registered once, enterprise/power tools in diversification group. | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`; `registry.ts#TOOL_REGISTRY` | source-verified | Pass |
| Reachable | Reads available across phases; diversified domain optional from state presence. | `registry.ts#availableToolsForState`; `active-domains.ts#activeDomains` | source-verified | Pass |
| Executed | Handlers project persisted diversified/power/insurance/NAV state. | `src/farmbench/runner/dispatcher.ts#invokeTool`; `tool-validation.ts#validateToolArgs` | source-verified | Pass |
| Effective | NAV/obligation reads derive from ledger and structures; decommission liability from `energySites`. | `diversified-enterprises.ts#diversifiedDecommissionLiabilityCents:397`; `scoring.ts#computeDetailedNav` | source-verified | Pass |
| Observable / recoverable | Capital needs and enabling tools disclosed before investment. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Read-only. | README.md | committed-artifact | Pass |
| Repeatable / economical | Read-only; economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** six named reads.
- **Registration / availability predicate:** across phases; diversified domain optional.
- **Handler:** read-only projections.
- **Engine mutation:** none.
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** diversified state validated by `assertDiversifiedState`.
- **Observation / alert:** notices with enabling tools.
- **Ledger / NAV / settlement:** structure/liability readouts.

## Positive path

Read offerings, sites, policies, obligations, NAV and power status before investing; confirm decommission liability visibility.

## Negative / guard path

No site/digester yields empty state, not fabricated assets.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`. Historical stage analysis above is retained; no runtime probe was run.
