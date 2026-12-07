# Stage 13 — Profit, invariants and repeatability

**Stage question:** Does a fixed-seed 365-day dry-bean year reconcile from seed, N, lime, protection, fuel, drying, freight, insurance and custom work through grade, receivables, inventory and NAV; does a second season on a 3-year rotation carry Sclerotinia memory; and do guard paths fail safely?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | full tool surface |
| Reachable | PASS | source-verified | opening scenario |
| Executed | PARTIAL (source) | source-verified | loop wired except post-harvest moisture management |
| Effective | PARTIAL | source-verified | most levers live; drying/bin management absent |
| Observable & recoverable | PASS | source-verified | financial report and NAV tools |
| Settled & durable | PASS | source-verified | ledger and year-boundary persistence |
| Repeatable & economical | **NOT VERIFIABLE** | source-verified | no 365-day fixed-seed run |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Tick / observation / ledger / scoring / invariants | `engine/tick.ts:87`, `engine/observe.ts:2931`, `engine/ledger.ts:147`, `engine/scoring.ts:1028`, `engine/state/invariants.ts:117` | source-verified | PASS |
| 3-year rotation interval | `engine/crop-quality.ts:1647` | source-verified | PASS |
| Sclerotinia host memory | `engine/crop-quality.ts:1608-1630`; `engine/pests.ts:487-495` | source-verified | PASS |
| Second-season durability | needs a run | — | NOT PROBED |
| Profitability | `catalog/data/crops/dry_bean.json` reference only | committed-artifact/historical | NOT ESTABLISHED |

## Trace

`end_day`/`runTick` → phase clock → agronomy/market/finance/storage Night passes → stand/soil/inventory/ledger → `buildObservation` → NAV/financial report → `scoreFarmRun` at terminal → `assertStateInvariants` → persisted snapshot → next year.

## Source-verified specifics

- The catalog 2,000 lb/ac × 35¢/lb reference has `provenance.economics.confidence: low`.
- Host-aware pathogen pressure and the 3-year interval are durable state readers, so a second season would read the first season's history.
- Guard paths proven in source: out-of-window harvest, 22% refusal, splits/FM refusal, no-caller-price, disposal once-key.

## Gaps

- No fixed-seed 365-day run was performed, so terminal-state reachability, harness robustness and real second-season Sclerotinia durability are unproven. Economics: **NOT VERIFIABLE**.
- The post-harvest loop cannot manage the crop's moisture (DB-01/DB-02/DB-03), so a wet harvest year is a materially different economic outcome from a dry one and neither is demonstrated.
