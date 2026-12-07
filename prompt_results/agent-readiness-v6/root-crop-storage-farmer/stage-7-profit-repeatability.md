# Stage 7 — Profit and repeatability

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. No dispatcher run was authorized, so profitability is **not re-probed**; this stage reports only what source can establish.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Cost and revenue surfaces exist: seed, spray, storage capital, freight, sale | source-verified | stages 2-6 sources |
| Reachable | A second root lot/cycle can be stored and sold; structure capacity can be extended | source-verified (structure) | `storage.ts#findOrCreateRootStructure` |
| Executed | Ledger postings for storage capital and sales exist | source-verified | `storage-logistics.ts#fundRootStore`; `markets.ts#sellSpotLot` |
| Effective | Storage loss is bounded (monthly 1-60%, cumulative cap 0.95) and single-writer | source-verified | `crop-quality.ts:1459-1467`; `lat.md/crops.md#Crop quality and rotation memory` |
| Observable/recoverable | Spoilage/grade refusal surfaces the enabling tool | source-verified | `lat.md/crop-operations.md#Hauling and storage` |
| Settled/durable | NAV includes structures and inventory through `computeDetailedNav`/`scoreFarmRun` | source-verified | `src/farmbench/engine/scoring.ts#computeDetailedNav:1647`, `#scoreFarmRun:1028` |
| Repeatable/economical | Not established: no fixed-seed run; potato storage loss can reach 12%/30 days at low storability plus clamp multipliers | not re-probed | `crop-quality.ts#potatoCureOutcome:177` |

## Trace

- **Tool/schema / registration:** same stored-lot and sale tools as stages 5-6.
- **Handler / engine mutation:** storage shrink and sale settle into ledger and inventory.
- **Scheduler/Night caller:** Night decay is the recurring cost driver.
- **Persisted state/invariants:** cumulative `storageLossPct` caps loss; terminal invariants run at commit.
- **Observation/alert:** storage holding window and spoilage alerts.
- **Ledger/NAV:** structures and remaining inventory valued; cash posted once per sale.
- **Source symbol:** `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav`.

## Verdict

Technical support for a repeat cycle: **present**. Economic viability for this persona: **not established**. With F24-01/F24-02 open, a run's storage economics are caller-influenced, so no seed-level profit claim is made.
