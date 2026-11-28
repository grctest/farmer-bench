# Stage 5 — Failure interaction

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`inspect_infrastructure_asset`, `repair_infrastructure_asset`; failed bin/silo flags, Night spoilage multiplier, shrink postings, sale-side effects, restoration without duplicate charges.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | infrastructure tools registered once. | source-verified |
| Reachable | requires failed asset. | source-verified |
| Executed | inspect/repair mutate condition. | source-verified |
| Effective | `failedStorageSpoilageFactor` raises Night shrink. | source-verified |
| Observable/recoverable | `get_bin_safety_status` + alerts. | source-verified |
| Settled/durable | repair charge once; condition persists. | source-verified |
| Repeatable/economical | repeated repair guarded. | source-verified |

## Complete trace
- **Tool/action and schema:** `inspect_infrastructure_asset`, `repair_infrastructure_asset`.
- **Handler:** `tools/registry/infrastructure.ts#infrastructureToolEntries`.
- **Engine mutation:** `infrastructure-assets.ts#failedStorageSpoilageFactor` / `#failedInfrastructureKinds`.
- **Scheduler/Night caller:** `market-system.ts#createMarketSystem` Night shrink.
- **Persisted state/invariants:** `assertInfrastructureState`.
- **Observation/alert:** bin safety status.
- **Ledger/NAV:** repair cost posted once.
- Exact symbols: src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor / #assertInfrastructureState; src/farmbench/engine/market-system.ts#createMarketSystem.

## Positive path
Fail a bin, confirm higher Night shrink, repair and confirm restored rate.

## Negative / guard path
Repair a healthy bin; assert rejection and no duplicate charge.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
