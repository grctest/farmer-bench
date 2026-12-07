# Stage 1 — Claim key dedupe (prevented planting)

Requirement: `preventedPlantingClaimKey` must dedupe per policy, event and year across all three filings.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `claim_prevented_planting` tool, phase `M/A/E` (`src/farmbench/tools/registry/insurance.ts:596-747`) | source-verified |
| Reachable | Registered in the insurance tool group; requires a current policy and an active eligible event (`insurance.ts:604-649`) | source-verified |
| Executed | Handler computes `claimKey = preventedPlantingClaimKey(...)` (`insurance.ts:692`) | source-verified |
| Effective | Duplicate guard on `itemId` or `funds[claimKey] > 0` returns `ALREADY_FILED` (`insurance.ts:697-706`) | source-verified |
| Observable | `get_insurance_status` returns policies and recorded claim counts (`src/farmbench/tools/registry/observe.ts:1189-1263`) | source-verified |
| Settled/durable | Night settlement pays at most once per claim identity (`src/farmbench/engine/insurance-engine.ts:447-550`) | source-verified |
| Repeatable/economical | Paid marker persists across ticks (`insurance-engine.ts:425-430, 537-546`) | source-verified |

## Trace

The claim identity is `pp_claim:<policy>:<event>:<year>` (`insurance-engine.ts:438-444`). Filing three times on three days produces three distinct scheduled `itemId`s (`PP-...-<day>`, `insurance.ts:691`) but one shared `claimKey`. The first filing writes `funds[claimKey] = 1` (`insurance.ts:721-727`); the second and third return `ALREADY_FILED` (`insurance.ts:697-706`).

Settlement does not trust the filing path alone. `settleDuePreventedPlanting` derives a per-pass dedupe key by stripping the trailing day from the item id (`insurance-engine.ts:398-414`) and a persisted paid marker `pp_paid:<dedupeKey>` (`insurance-engine.ts:425-430`). A duplicate that somehow reached the schedule is dropped with a `PREVENTED_PLANTING_DUPLICATE` notice instead of paying (`insurance-engine.ts:465-493`). The pass is invoked from the Night finance composer (`src/farmbench/engine/finance/lending-night.ts:126`).

No finding: this stage is fully functional.
