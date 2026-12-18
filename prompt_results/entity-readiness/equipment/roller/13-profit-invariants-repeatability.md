# Stage 13 — Profit, invariants and repeatability

**Stage verdict: Not verifiable**
**Evidence class: source-verified** for the static seams; **no runtime-probed** season was executed. No dispatcher success, terminal-state reachability or per-seed profit is claimed.

## Scenario / provenance
Seed / ruleset / opening scenario / horizon: **none used**. Per the operator constraint, no fixed-seed dispatcher probe was authorized and no tests were run. Runtime behavior was **not re-probed**; this stage relies on static file/symbol evidence only. A nominal persona (own or hire the roller for a 365-day season, service/repair/lay up, then keep/sell/auction) is described but not executed.

## Requirement
Reconcile a fixed-seed 365-day run through purchase/lease, diesel, attach/travel, maintenance, breakdowns, parts, lay-up and resale, then receivables/NAV; repeat a second season to prove condition/hour/service memory persists; prove guard paths fail safely; report technical support and economic viability separately.

## Evidence matrix

| Gate | Verdict | Source symbol | Evidence |
|---|---|---|---|
| Invariants at post-invoke and tick | Pass (static) | `runner/dispatcher.ts:1618-1620`, `engine/tick.ts#runTick` (`assertStateInvariants`, `assertSummaryInvariants`) | Static call sites confirmed; not executed. |
| Ledger/posting once | Pass (static) | `engine/ledger.ts#postLedgerEntry` once-key + uniqueness assert | All-or-nothing postings with once keys; no double-post path found statically. |
| Condition/hours/service memory across seasons | Pass (static) | `withRecomputedResale`, `lastServiceEngineHours`, `odometerKm`, `layUpThroughYearIndex`, `coldExposureCount` per-year reset, `scoring.ts:780-783` | State fields persist in `state.machinery.machines`; no static reset-at-year-boundary path for condition/hours found. Not runtime-verified. |
| Cost components all have live seams | Pass (static) | buy/lease handlers, `machineFuelBurnL`/`fuelDeliveryCostCents`, `runScheduledMaintenance`, `repairQuoteCents`, `MACHINE_LAY_UP_COST_CENTS`, `auctionSettlement`, `postLedgerEntry` | Every cost line is sourced from a live handler/tick system; no inert catalog-only economics. |
| A 365-day fixed-seed run reaches terminal state without harness faults | Not verifiable | — | Requires a dispatcher/season run; not performed. Source-only audit must not claim runtime success. |
| Roller economic viability for a seed | Not verifiable | — | No fixed seed executed; generic reference profitability and one seed cannot establish entity profitability. ROLL-USED-NAV shows a source-verified acquisition-side NAV gap but not a per-seed P&L. |
| Guard paths fail safely | Pass (static) | stage 12 evidence matrix | Refusals are non-destructive with enabling tools; not runtime-executed. |

## Complete trace
- **Public tool/action + schema:** full roller lifecycle tool set (buy/lease, configure, work order, refuel, repair, lay-up/unlay, sell/auction/relist, reads) — schemas verified in stages 1-12.
- **Registration / availability predicate:** `TOOL_REGISTRY`/`providerVisibleTools`/`availableToolsForState` verified; no shadow registration.
- **Handler / engine mutation / scheduler / observation / settlement:** traced across stages 1-12; dispatcher normalization (`normalizeToolArgKeys` → `validateToolArgs`) and post-invoke invariants confirmed at `runner/dispatcher.ts:1361-1362,1618-1620`.
- **Persisted state / invariants:** `state.machinery.machines`, `finance`, `ledger`, `workOrders`, `fields`, `inventory`; invariant hub at effect/tick boundaries.
- **Ledger / NAV settlement:** `postLedgerEntry` once keys; `scoreFarmRun` machinery NAV from `resaleValueCents`; sale removes the asset and credits cash once.
- **Exact source symbols:** `runner/dispatcher.ts`, `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants`, `engine/machinery.ts#withRecomputedResale`, `#realisticResaleValueCents`.

## Technical support vs economic viability
- **Technical support:** source-verified broad support for every lifecycle seam; no source-level core-loop blocker found beyond the open Low alias and the Medium acquisition economics. But a 365-day run's fault-free reachability is **not verified**.
- **Economic viability:** **not established**. No fixed-seed season was executed. A source-verified economic friction (ROLL-USED-NAV) exists at acquisition; it is not a per-seed profitability proof.

## Resolved since prior audit
No prior finding specific to runtime verification; the earlier "profit/invariants/repeatability" stage was already Not verifiable and remains so under the operator's no-runtime-probe constraint.

## Findings
None newly discovered here. See [findings-and-fixes.md](findings-and-fixes.md) for the two open findings and [verification.md](verification.md) for the explicit no-probe record.

Back to the [pack index](README.md).
