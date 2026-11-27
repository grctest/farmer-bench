# Stage 2 — What it actually does versus what it only records

**Stage verdict: Partially functional.** `accept_contract` really binds living colony IDs and writes `apiarySeams.fieldId`, and settlement consumes that seam — but the rented colonies are *excluded* from the crop pollination factor, so the contracted field receives no positive pollination benefit from the rental.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Accept binds specific living colony IDs | source-verified | `tools/livestock/registry-apiary-contracts.ts:260-283` (filters live/unreserved, `.slice(0,hiveCount)`) | PASS |
| Colonies moved onto contracted field through apiary seams | source-verified | `registry-apiary-contracts.ts:297-311` (upserts `seam.fieldId = offer.fieldId`) | PASS |
| Seam is consumed by settlement / overlap | source-verified | `engine/bees.ts:1216-1219` (`bloomOverlapDays`), `1322-1346` (`deliveredColonyIds`) | PASS |
| `activePollinationContractColonyIds` reflects the change | source-verified | `engine/bees.ts:559-575`; callers `agronomy.ts:656`, `crop-completion.ts:1092,1124`, `bees.ts:750`, `registry-apiary-harvest.ts:67` | PASS |
| Rented colonies increase pollination of the contracted field | source-verified | `effectiveHives(state.apiary, rentedColonyIds)` **excludes** them: `agronomy.ts:656-661,722-733`; `crop-completion.ts:1124-1137`; `canonicalPollinationFactor` `agronomy-field-weather.ts:8-30` | **FAIL (BP-02)** |
| Rented colonies stop contributing on-farm (honey + generic pollination) | source-verified | `bees.ts:975-985` zeroes nectar for `rentedColonyIds`; `effectiveHives` excludes them | PASS |
| Contract without seam effect would be only a record | source-verified | Seam write is real, so this is not the failure mode; the failure is the missing *crop yield credit* | PASS |

## Full trace

- **Public tool/action + exact schema.** `manage_bees action=accept_contract` with `offerId`, `hiveCount` (positive integer), `fieldId`, `cropId`. Schema keys at `input-schema-fallbacks.ts:462-463`; validation at `dispatcher.ts:1169` then normalize at `:1387`.
- **Registration/availability predicate.** `apiary.ts:41-53`; M/A/E; reachable without hidden apiary state (stage 1).
- **Handler.** `manageApiaryContracts` `accept_contract` branch `registry-apiary-contracts.ts:228-324`: regenerates offers via private `pollinationOffers`, finds matching `offerId`, validates `hiveCount`, computes reserved set from prior accepted contracts (`:260-267`), selects colony IDs (`:268-276`), builds `FieldedContract` (`:284-296`), writes seams (`:299-311`), returns new state with `apiaryContracts` appended (`:312-323`).
- **Engine mutation.** Contract appended to `state.apiaryContracts`; seams upserted; no work order/machine/staff mutation.
- **Scheduler/Night caller.** `createApiarySystem` (`bees.ts:728-1522`) reads rented IDs each tick (`bees.ts:750`) and zeroes their nectar (`:978`); settlement at Night after `endDay` (`:1312-1441`). Runs via `systems.ts:188` → `tick.ts:99-101`.
- **Persisted state + invariants.** `ApiaryPollinationContract` shape `bees.ts:263-285`; `assertApiaryContracts` `invariants-livestock.ts:415-494` called from `invariants.ts:119`. Note the acceptance-time invariant hazard in BP-01 (stage 4).
- **Observation/alert.** Per-colony contract join exposes only `bloomOverlapDays`/`deliveryBasis` (`observe-views.ts:1831-1845`); `inspect_contracts` returns full contracts (`registry-apiary-contracts.ts:192-198`).
- **Ledger/NAV settlement.** See stage 10 — fee posts as cash revenue; `settlementKind` is `delivery` iff `fulfilledColonies > 0` (`bees.ts:1370`).
- **Evidence class:** source-verified; runtime not re-probed.

## Findings

- **BP-02 (High)** — rented colonies are subtracted from the very `effectiveHives` count that drives crop pollination; no field-specific pollination credit exists. `agronomy.ts:656-661,722-733`; `crop-completion.ts:1124-1137`; `bees.ts:591-605`.
