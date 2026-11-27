# Stage 7 — Safety, food-safety and traceability

Food-safety and traceability authorities exist and are observable through status tools, but the `donate` handler consumes none of them. A residue-held, sample-graded-contaminated, or untraceable lot can be donated silently.

Baseline: seed 1 / standard / opening `standard` / 365 days, source-only, runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Residue hold gate is a real engine authority | source-verified | `src/farmbench/engine/food-safety.ts:42` (`residueTestRequired`), `:119` (`residueTestOutcome`), `:227`, `:241-247`, `:378` (`lotHoldActive`), `:406` | Pass (engine) |
| Traceability gate is a real engine authority | source-verified | `food-safety.ts:292-320` (`traceabilityComplete` requires stable identity + origin/seedLot/harvestReport/processedFrom); `:343` (`traceabilityLotId`) | Pass (engine) |
| Neighbour sale enforces withdrawal/traceability | source-verified | `engine/community.ts:203-260` (`neighbourSaleBlock` → `chainAuditReport`, `apiarySaleBlocked`, `finishedGoodSaleBlock`); called at `tools/registry/community.ts:419-426` | Pass for honey/processed_ only; generic crops return `null` at `community.ts:239` |
| Donation enforces the same gates | source-verified | `tools/registry/community.ts:553-665` — no call to `neighbourSaleBlock`, `traceabilityComplete`, `residueTestOutcome`, `lotHoldActive`, or any grade predicate | **Fail** |
| Gates visible before donation | source-verified | `tools/registry/w3-read-tools.ts:358-429` (`get_food_safety_status` includes `traceable`, `holdActive`, `saleBlock`); `tools/registry/quotes.ts:480-500` (`get_lot_provenance` with `grade`); `tools/registry/markets-specialty.ts:579` (`sample_lot`) | Pass |
| Violated gate gives specific non-destructive rejection + recovery | source-verified | `neighbourSaleBlock` returns codes `HONEY_WITHDRAWAL_ACTIVE`, `WITHDRAWAL_ACTIVE`, `TRACEABILITY_INCOMPLETE` with `enablingTool` (`community.ts:203-260`); `donate` has no such codes | **Fail** for donation |
| Recovery tools exist (regrade/recondition/hard stop) | source-verified | `tools/registry/storage.ts:435-479` (grade after drying), `tools/registry/markets-specialty.ts:579` (`sample_lot`), `tools/registry/value-added-processing.ts:47` (processing) | Pass for sale paths, not wired to donate |

## Full operational trace

- **Public tool / action + exact schema.** `donate` product branch (`product`, `quantity`) — `tools/registry/community.ts:565-620`; read-only companions `get_food_safety_status` (`w3-read-tools.ts:358-429`, phase `*`), `get_lot_provenance` (`quotes.ts:480-500`), `sample_lot` (`markets-specialty.ts:579`).
- **Registration / availability predicate.** All in `TOOL_REGISTRY` (`registry.ts:182`, `:380-429`); reads available in all phases; donate in `M/A/E`.
- **Handler.** `donate` at `community.ts:553-665`; safety authorities at `food-safety.ts:42/119/297/378`; sale gate at `engine/community.ts:214`.
- **Engine mutation.** On the failing (unsafe) path the handler still debits inventory and grants standing/reputation; on the success path the same. No hold is checked.
- **Scheduler / Night caller.** None for donation safety; residue lot holds are stamped by other paths (`food-safety.ts:241-247`) and cleared by time (`lotHoldActive` at `:378`).
- **Persisted state + invariants.** Lot `lotHoldUntilTick`, `residueTestResult`, `origin` fields live on `InventoryLotState`; no donation-specific invariant. `assertStateInvariants` (`invariants.ts:89`) does not check donation safety.
- **Observation / alert.** `get_food_safety_status` reports it, but no alert names `donate` as a blocked action; `communityAlerts` (`community.ts:974-1005`) covers complaints only.
- **Ledger / NAV settlement.** No ledger posting; unsafe donation still earns standing and therefore NAV credit (FB-03).
- **Exact source symbols / evidence class.** All **source-verified**.

## Seven gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partial | Safety read tools exposed; no donation safety arg required |
| Reachable | Pass | Safe and unsafe lots equally reachable |
| Executed | Pass | Handler runs |
| Effective | **Fail** | No safety/traceability variable changes acceptance (FB-01) |
| Observable + recoverable | **Fail** | Status readable, but no donation rejection code or enabling tool |
| Settled + durable | Partial | Unsafe donation persists as standing gain with no hold record |
| Repeatable + economical | Partial | Unsafe-lot donation repeatable (FB-01/FB-04) |

Findings: **FB-01 (High)**, **FB-03 (High)**, **FB-04 (Medium)**.
