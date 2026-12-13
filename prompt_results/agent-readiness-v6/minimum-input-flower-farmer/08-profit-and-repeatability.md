# Stage 8 - Profit and repeatability

Persona: minimum-input flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Evidence: source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Costs and revenue reconcile into cash and NAV | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts#detailedNavSync` | NAV reads balance-sheet projections of the same ledger |
| Flower enterprise budget aggregates revenue and costs | source-verified | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` | Per-crop labour, cooler, packing and cull loss with posting provenance |
| Every cut's lot is unique and history is bounded | source-verified | `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` | Rotation history and graded-lot stamps validated |
| Cut-cycle replay is pinned | source-verified | `src/farmbench/engine/crop-zones.ts#assertFlowerCutRolloverReplay` | Day-365/730 replay cannot reset cuts twice |
| Second cycle repeats | source-verified | `src/farmbench/engine/flower-contract.ts#FlowerCuttingState`, `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | Stand resets between cuts; a new planting starts a new year cycle |
| Bankruptcy gate is single-source | source-verified | `src/farmbench/engine/scoring.ts#bankruptcyReason` | Terminal failure shared by snapshots/dispatcher/scoring |
| Economic viability for this persona | not established | - | Requires a fixed-seed dispatcher run; none was authorized or executed |

## Trace

- Public tool/action and schema: end-of-run scoring plus `get_nav_breakdown`, finance reports; `end_day`/`end_phase` advance the clock.
- Registration and availability predicate: observe/finance domains, phase `'*'` reads.
- Handler: scoring and reporting read the ledger.
- Engine mutation: none for reads; Night posts the day's settlement.
- Scheduler/Night caller: `runNightDomainPasses` and the finance Night composer.
- Persisted state and invariants: ledger, inventory, structures, harvest summaries; `assertStateInvariants`.
- Observation/alert: financial report, cash-flow projection, payable wall.
- Ledger/NAV settlement: scored NAV at year end; forced-liquidation mark alongside the holding mark.
- Repeatability: year boundary handled by cut-cycle and history bounds.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes (settlement). Effective: yes (posts reach cash). Observable: yes. Settled/durable: yes by invariant design. Repeatable: yes by design. Economical: **not verified**.

Stage verdict: technically supported (source-verified); economic viability not verifiable from source alone. Source arithmetic does show the persona's "cheap" premise is strained: a mandatory 400,000-cent cooler plus 48,000 cents/ac hand-cutting and an 8c/seed mix precede any bunch revenue.
