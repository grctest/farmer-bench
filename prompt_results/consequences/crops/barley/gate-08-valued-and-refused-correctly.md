# Gate 8 — Valued and refused correctly (barley)

Verdict: **Partial.** The shared lot reader applies persisted DON/germination/moisture truth at spot and specialty outlets, but `settle_elevator` lifts a malting premium from a frozen harvest report keyed to `lot.grade ∈ {malting, feed}` rather than the effective grade, and the co-op handler accepts a crop its catalog channel excludes.

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730 for rotation/Fusarium), `realism_v1` for zone/weather seams. Runtime **not re-probed**.

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `settle_elevator`, `settle_specialty_contract`, `deliver_to_coop`, `sell_product` (redirect for raw crops). |
| Registration / availability predicate | Phase `M/A/E`; raw crop lots are redirected from `sell_product` to crop channels (`src/farmbench/tools/registry/market-sale-redirect.ts`). |
| Handler | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:632-674`, `src/farmbench/tools/registry/logistics.ts#settle_elevator:1406`, `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract:807`, `src/farmbench/tools/registry/community.ts#deliver_to_coop:511`. |
| Engine mutation | Lot consumption and cash posting through `src/farmbench/engine/markets.ts#sellSpotLot:932`; specialty settlement `src/farmbench/engine/specialty-contracts.ts#maltingBarleySettlementCents:498`. |
| Scheduler / Night caller | Not applicable (agent-invoked sales), except Night limit-order fills which use `effectiveGradeForLot` (`drying.ts:1382`). |
| Persisted state | Lot grade, `donRiskPct`, `germinationPct`, `moisturePct`, `proteinPct`, `harvestReport`, `storageQuality`; signed contract seam; co-op equity/patronage. |
| Observation / alert | `get_inventory` / `readGrainLotQuality` (`observe-views.ts:1267`); sale previews and refusals. |
| Recovery action | Dry, regrade, route to feed, sign a contract before harvest. |
| Buyer / disposal gate | `GRADE_DISCOUNTS` (`src/farmbench/engine/grade-discounts.ts:15`) → `settledLotPriceCents:476` → `buildSettlementTicket` (`elevator.ts:922`). |
| Ledger / NAV settlement | `postLedgerEntry`; inventory consumption `consumeInventoryQuantity` (`storage-logistics.ts:873`); NAV `computeNav`. |
| Exact source symbol | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:476`; `src/farmbench/engine/crop-quality.ts#cropQualityRefusal:2309`; `logistics.ts:1826-1865`. |
| Evidence class | **Source-verified**; channel table **committed-artifact** (`src/farmbench/catalog/data/markets/markets.json:43-61`). |

## One persisted truth at spot and specialty

- `settledLotPriceCents` overrides the passed grade: DON ≥ 50 → `sample`; `malting` with germination < 95 → `feed`; bruise caps; moisture above the severe gate → `sample` (`market-sale-paths.ts:483-522`).
- `cropQualityRefusal` reads lot-carried don/germination/protein/moisture, so a caller grade cannot clear a persisted refusal (`crop-quality.ts:2321-2404`).
- `GRADE_DISCOUNTS` prices `malting` at 0, `feed` at 0.12, `sample` at 0.15 (`grade-discounts.ts:27,42,47`), and every outlet forwards the same table (`elevator.ts:322-338`).

## Mismatches

- **`settle_elevator` malting premium bypass.** Lines 1826-1865 apply `maltingBarleySettlementCents` whenever `lot.grade === 'malting' || lot.grade === 'feed'` and `maltingContractClaimStatus` passes, with no contract requirement and no check of `effectiveGrade`. A `feed` lot (or a lot capped to `sample` by bin mixing, inspection or storage mycotoxin) can be paid `price + 150` ¢/bu. The claim also reads `harvestReport.germinationPct` (frozen at harvest) instead of the live `lot.germinationPct`. Reachable only from a lot whose harvest report carries protein and germination, i.e. the legacy whole-field path; zoned lots have no such report.
- **`deliver_to_coop` crop mismatch.** The `coop_contract` catalog channel lists no `barley` (`markets.json:43-54`), yet `deliver_to_coop` accepts any bushel lot and pays the channel's 2% premium (`community.ts:631-691`).
- **`coop_contract` is not in the ranked haul destinations for barley** because `rankHaulDestinations` filters on `channel.crop_ids` (`logistics.ts:470-478`); the only way to reach it is the separate community handler.
- `feed_mill` is a receiving key with capacity (`grain-handling/receiving.json:26-29`) but not a market channel; `settle_elevator` accepts it as `dest` and falls back to the top-ranked offer's premium/basis (`elevator.ts#destinationRealizedPriceCents:1270-1300`).
- A signed `malting_barley` specialty contract is invisible to `hasOpenContractForCrop` (`crop-completion.ts:491-498`), so the harvest still applies the 0.8 contract fallback to the lot value.
