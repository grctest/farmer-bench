# Gate 4 — Propagating

> Required proof: failure reaches neighbours, rotation crops, shared capacity/header, bins, buyers and
> liabilities through real callers.

**Verdict: Partial.**
Run identity: seed 1, `realism_v1`, 365 days, `full`/`individual` resolved, `baseline`/`standard`/`pragmatist`. Runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `spray_field`, `harvest_field`, `manage_storage`/`store_grain`, `sell_spot`, `settle_elevator`, `sign_marketing_contract`. |
| Registration and availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`. |
| Handler | Field-work, storage, markets and logistics handlers. |
| Engine mutation | Drift complaint standing; rotation history; shared machine wear; bin co-storage stamps; buyer standing/receivables. |
| Scheduler/Night caller | Scheduler wear/fuel pass; `market-system` Night (co-stored risk, shrink, contracts); `finance-system` Night (obligations). |
| Persisted state | `community` neighbour standing, `fieldHistory`/`zoneHistories`, machine condition/outOfService, `storageQuality`/`coStoredMateRiskIndexes`, `market.contracts`, receivables, notices, ledger. |
| Observation/alert | Neighbour standing readout, `SPRAY_DRIFT` complaint notice, machine breakdown alerts, bin heating notices, contract/delivery deadlines. |
| Recovery action | Drift remediation/standing, repair machine, isolate/dry the wet lot, contract appeal, pay lien. |
| Buyer/disposal gate | Buyer standing multipliers and liens in `settledLotPriceCents` / `#sellSpotLot`; `#buyerStandingBlock`. |
| Ledger/NAV settlement | Postings for repairs, storage losses, contract settlements; NAV reads inventory/receivables. |
| Exact source symbols | `src/farmbench/engine/community.ts#recordDriftComplaint`, `#communityTermsMultiplier`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`; `src/farmbench/catalog/data/equipment.json` (`corn_header_8row` `crop_scope` includes `sorghum`); `src/farmbench/engine/drying.ts#applyCoStoredRiskIndexesNight`; `src/farmbench/engine/marketing-contracts.ts`. |
| Evidence class | source-verified; equipment scope committed-artifact. |

## Real propagation paths

1. **Shared machine/header (real).** The opening fleet's `grain_header_20ft` does *not* scope sorghum;
   `corn_header_8row` does (`crop_scope: ["corn","corn_early","sorghum","sunflower"]`). A sorghum
   harvest therefore competes with corn for the same header. A wrong header is refused at booking
   unless `mismatchOverride`, and then settles `HEADER_MISMATCH_LOSS_PCT` (18% field loss + 5%
   dockage) through `src/farmbench/engine/harvest.ts#headerMismatchOutcome`.
2. **Rotation memory (real).** Sorghum shares the `sorghum_small_grain` host group with
   wheat/barley/oats/rye (`#ROTATION_PATHOGEN_HOST_GROUPS`), and `#rotationPathogenPressure` feeds
   `#refinedRotationQualityFactor` (clamped 0.72–1.05), which is folded into planting quality.
   Sorghum after soybean also earns the +2% legume-predecessor credit (`#refinedRotationQualityFactor`).
3. **Neighbours (real but bounded).** Drift complaints dock neighbour standing through
   `#recordDriftComplaint`/`#recordDriftComplaintAtMagnitude`; standing feeds
   `#communityStandingMultiplier` and `#communityTermsMultiplier`. Off-farm spread of pests/lots is
   explicitly out of scope (`src/farmbench/engine/infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE`).
4. **Bins (real).** Co-stored lots share risk indexes (`#applyCoStoredRiskIndexesNight`,
   `#coStoredContagionUplift`), and a wet sorghum lot raises its mates' heating/sample risk until the
   wet lot is moved out (paid isolation).
5. **Buyers and liabilities (real).** Buyer standing, delivery-miss penalties and lien guards apply
   to sorghum sales through `settledLotPriceCents` / `#sellSpotLot`; contract shortfall posts
   buyback and lien entries (`src/farmbench/engine/marketing-contracts.ts`).

## The gap

**Unharvested carry-over does not propagate.** `src/farmbench/engine/field-history.ts#unharvestedCarryoverFitnessFactor`
is consumed by `#applyPlantCompletion`, but its evidence source is a field-history row with no
`yieldPerAcre`. The only planting-row writer, `#withPlantingHistoryQuality`, has **no live caller**
(grep: definition only; history rows are written by harvest, cover termination and flower final cut,
all with a yield). `UNHARVESTED_HISTORY_MARKERS` also lists only `pumpkin` and `dry_bean`, not
`sorghum`. So a never-harvested sorghum stand propagates no successor fitness haircut: the successor
gets factor exactly 1. See `findings-and-fixes.md` F3/F4.
