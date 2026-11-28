# Stage 6 — Failure drills

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_bin_safety_status`, irrigation/housing tools; failed wells/pumps block irrigation, failed barns reduce housing, failed bins raise Night shrink, repairs restore the exact seam.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | infrastructure tools registered once. | source-verified |
| Reachable | requires installed failed asset. | source-verified |
| Executed | inspect/repair mutate condition; Night reads failures. | source-verified |
| Effective | failed kinds gate irrigation/housing/shrink. | source-verified |
| Observable/recoverable | failure notices with enabling tools. | source-verified |
| Settled/durable | repair charge once; condition persists. | source-verified |
| Repeatable/economical | repeated repair of healthy asset guarded. | source-verified |

## Complete trace
- **Tool/action and schema:** `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_bin_safety_status`.
- **Handler:** `tools/registry/infrastructure.ts#infrastructureToolEntries`.
- **Engine mutation:** `infrastructure-assets.ts#failedInfrastructureKinds` / `#failedStorageSpoilageFactor`.
- **Scheduler/Night caller:** `market-system.ts#createMarketSystem` Night shrink; `drying.ts#grainNightShrinkLoss`.
- **Persisted state/invariants:** `assertInfrastructureState`.
- **Observation/alert:** `buildObservation` failure alerts.
- **Ledger/NAV:** repair cost posted once.
- Exact symbols: src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds / #failedStorageSpoilageFactor; src/farmbench/engine/market-system.ts#createMarketSystem; src/farmbench/engine/drying.ts#grainNightShrinkLoss.

## Positive path
Fail a well, confirm irrigation blocked, repair and confirm restored.

## Negative / guard path
Repair a healthy asset; assert rejection and no duplicate charge.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
