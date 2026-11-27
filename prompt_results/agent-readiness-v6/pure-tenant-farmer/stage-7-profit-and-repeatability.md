# Stage 7 — Profit and repeatability

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Evidence labels: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Complete trace

| Gate | Source-verified evidence | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified |
| Reachable | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | `src/farmbench/runner/dispatcher.ts#invokeTool` validates via `src/farmbench/runner/tool-validation.ts#validateToolArgs`, normalizes keys via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, then calls `tool.invoke`. `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on committed state. | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Effective | `computeDetailedNav` records `leaseRentLiability` as audited-but-excluded; `contractedLeaseRentCents` values remaining fixed/crop-share rent for the current term. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |
| Observable / recoverable | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Settled / durable | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |
| Repeatable / economical | A second lease cycle is structurally available, but no fixed-seed persona run was executed; technical repeatability is source-verified only, economics are not verifiable. | `README.md` | source-verified / committed-artifact |

## Evidence matrix

| Check | Public tool/action & schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Full loop | `get_nav_breakdown`, `get_upcoming_obligations`, `get_lease_status`, `sell_spot` and the stage-4 settlement tool. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` composes the per-domain entry arrays; `providerVisibleTools` filters and `exportToolSchemas` emits closed schemas. `availableToolsForState` applies domain/phase gating. No duplicate registration was found for the tools listed below (source-verified). | Scoring aggregates lease rent into obligations but explicitly excludes the rent liability line from NAV liabilities to avoid double counting. | Night settlement posts fixed and share rent; scoring consumes the resulting ledger. | Ledger, receivables, inventory and NAV persist across ticks; invariants check lease/rent seams. | `src/farmbench/engine/observe.ts#buildObservation` is the public observation surface; alerts/deadlines are assembled through `src/farmbench/engine/observe-alerts.ts`. | Ledger postings go through `src/farmbench/engine/ledger.ts`; `src/farmbench/engine/scoring.ts#computeDetailedNav` and `scoreFarmRun` produce NAV/outcome. No double posting was proven; no runtime settlement was observed. | `src/farmbench/engine/scoring.ts#computeDetailedNav`; `src/farmbench/engine/lease-engine.ts#remainingContractedLeaseRentCents`; `src/farmbench/engine/state/nav.ts#assessNavAcrossStates`; `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Not functional |

## Gate assessment

Source-verified defects F20-01 and F20-02 distort the rent side of the profit equation; economic outcome is not verifiable from source. The published scripted baseline is unprofitable on seeds 1-3 (committed-artifact) and is not persona evidence.

## Findings touching this stage

- **F20-01 (Medium):** `settle_crop_share` schedules items of kind `crop_share_settlement`, but `upcomingObligationItems` only admits `contractor_booking`, `lease_payment` and `coop_capital_call`; the pending flex/crop-share rent is absent from `get_upcoming_obligations` payable wall.
- **F20-02 (Medium):** Flex settlement revenue is `Math.max(0, accountBalanceCents(state.ledger, "crop_sales"))`, i.e. cumulative whole-farm crop-sales revenue across all leases and years, not revenue attributable to the leased acreage or the current year; landlord rent can be inflated by unrelated sales.

Regression scenarios and exact fixes are in [findings-and-fixes.md](findings-and-fixes.md).
