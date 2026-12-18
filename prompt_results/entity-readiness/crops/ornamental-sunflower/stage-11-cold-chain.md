# Stage 11 — Cold chain: holding, decay by condition, decay-to-price

Evidence class: **source-verified** (no runtime probe). Gates E/R/X/F/O/S/P (S partial).

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | pass | `build_structure structureKind=flower_cooler`, `manage_storage action=hold_flowers` |
| Reachable | pass | cash/contractor/capacity gates; `COOLING_REQUIRED`/`COOLER_FULL` codes |
| Executed | pass | cooler build/hold and nightly decay callers are live |
| Effective | pass | temperature/humidity drive grade/vase-life decay; price follows persisted grade |
| Observable/recoverable | pass | holding conditions on lot, expiry notices, enabling tools |
| Settled/durable | partial | decay persists, but the cut lot has no `storageStructureId` and no capacity gate at cut (OS-03) |
| Repeatable/economical | pass (static) | cooler capital/holding memo cost posted; no self-heating applied |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Bunch-denominated cooler with published conditions | `infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` (2,400 bunch capacity, 3.5 °C, 92.5% RH, 400,000¢ capital), `#FLOWER_COOLER_CAPITAL_CENTS`, `#INFRASTRUCTURE_ASSET_KINDS` includes `flower_cooler` | source-verified |
| Hard cooling gate right after cut | `crop-completion.ts#applyFlowerHarvestCompletion` calls `flowerCoolingGate`; without a cooler the order queues with `COOLING_REQUIRED`, stand intact | source-verified |
| Capacity gate + structure stamping at hold | `infrastructure-assets.ts#flowerCoolerCapacityGate`; `tools/registry/storage.ts#holdFlowers` stamps `storageStructureId` and holding setpoints and ignores caller keys | source-verified |
| Nightly decay driven by persisted conditions | `crop-quality.ts#advanceStoredCropQuality` (flower branch) → `flower-quality.ts#advanceFlowerQuality`; called from `agronomy.ts:2196` and `market-system.ts` | source-verified |
| Decay flows into price | `flower-enterprise.ts#settleFloristDemand` and `market-channels.ts#sell_direct` price from `persistedFlowerSaleGrade` (decayed grade) via `settledLotPriceCents` | source-verified |
| No oilseed self-heating / 8–10% moisture rules | flower lots carry `handlingClass: ornamental`, null moisture; `siloHeatingRisk` applies to grain/feed lots only | source-verified |
| Cut lot not linked/capacity-gated | `applyFlowerHarvestCompletion` stamps setpoints but not `storageStructureId`; `flowerLotHoldingFailed` treats unstamped lots as not failed | source-verified |

## Complete trace

- **Public tool/action + schema:** `build_structure` (`structureKind: flower_cooler`, closed schema), `manage_storage action=hold_flowers` (`lotId`; caller temp/RH/grade/price ignored), `get_structure_status`.
- **Registration & availability:** build at `tool-plumbing.md` order 46.7; hold via `manage_storage`; cooling gate requires a serviceable cooler.
- **Handler:** `buildFlowerCoolerStructure` posts capital and appends a NAV-bearing structure + service asset; `holdFlowers` writes setpoints/structure onto the lot; `applyFlowerHarvestCompletion` gates cutting on cooler serviceability.
- **Engine mutation:** structure/asset state, lot `storageStructureId`/`storageQuality`, nightly `grade`/`turgorPct`/`damagePct`/`remainingVaseLifeDays`, `storageLossPct`, and quantity/value haircut.
- **Scheduler/Night caller:** Night decay in `agronomy.ts#advanceStoredCropQuality`; expiry/settlement notices in `labor-system.ts#advanceFlowerEnterpriseNight`.
- **Persisted state & invariants:** holding setpoints and `lastFlowerDecayOrdinal` on lot; storage-capacity invariant enforces occupancy for *linked* lots only (unstamped lots bypass it).
- **Observation/alert:** `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED`/`FLOWER_SETTLEMENT` notices with deadline-wall mirroring; `saleConditionProvenance` discloses cooler setpoints.
- **Ledger/NAV settlement:** cooler build + operating memo cost allocated across flower crops by bunch activity (`flowerEnterpriseBudget`); decayed grade reduces sale revenue.
- **Exact source symbols:** `infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate`, `#flowerLotHoldingFailed`, `#FLOWER_COOLER_BUILD_SPEC`; `crop-quality.ts#advanceStoredCropQuality`; `flower-quality.ts#advanceFlowerQuality`.

## Findings

- OS-03 (Medium): cut lot is not linked to its cooler and is not capacity-gated at cutting; a failed cooler cannot downgrade it at sale and over-capacity lots are minted.

**Stage verdict: partially functional** (cold-chain build/hold/decay/price loop is live; cut-time linkage and capacity gate are missing).
