# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening (zero-owned-acre state not probed) · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`get_run_config`, `get_lease_status`, `get_land_auctions`, `get_upcoming_obligations`, `get_nav_breakdown`; how to reach a zero-owned-acre state from the actual opening, not assuming a built-in tenant opening.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Five reads registered once with phase coverage. | `src/farmbench/tools/registry/leases.ts#leasesToolEntries`; `land-auctions.ts#landAuctionsToolEntries`; `registry.ts#TOOL_REGISTRY` | source-verified | Pass |
| Reachable | Reads available across phases; lease domain optional from lease presence. | `registry.ts#availableToolsForState`; `active-domains.ts#activeDomains` | source-verified | Pass |
| Executed | Handlers project persisted lease/auction/obligation/NAV state. | `runner/dispatcher.ts#invokeTool`; `tool-validation.ts#validateToolArgs` | source-verified | Pass |
| Effective | Payable wall driven by scheduled kinds (F20-01 gap for share settlement); NAV from ledger/structures. | `obligations-night.ts#upcomingObligationItems:57-118`; `scoring.ts#computeDetailedNav` | source-verified | Partial |
| Observable / recoverable | Lease status and obligations expose due days/amounts. | `obligations-night.ts#upcomingObligationItems` | source-verified | Pass |
| Settled / durable | Read-only. | README.md | committed-artifact | Pass |
| Repeatable / economical | Read-only; tenant profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** five named reads.
- **Registration / availability predicate:** across phases; lease domain optional.
- **Handler:** read-only projections.
- **Engine mutation:** none.
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** lease records validated by invariants.
- **Observation / alert:** obligation notices with enabling tools.
- **Ledger / NAV / settlement:** NAV read excludes leased land as owned value.

## Positive path

Read run config, lease status, auctions, obligations and NAV; confirm no owned-land assumption blocks discovery.

## Negative / guard path

No leases yields empty lease status, not fabricated tenure.

## Findings raised in this stage

- **F20-01 (Medium)** touches the payable wall shown here. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
