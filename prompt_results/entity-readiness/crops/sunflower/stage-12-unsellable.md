# Stage 12 — Unsellable and failed output

## Verdict: Partially functional (source-verified)

Sample grade, mycotoxin suspicion, the 15% severe gate on `sell_spot`, the 0.8
contract fallback, the identity-failed refusal and the spot-sale fallback
exist and do not mint cash. Two gaps weaken the fail-closed story: a wet
`lb` sunflower lot bypasses the shared severe gate at direct/specialty outlets
(F-02), and the specialty oil identity gate does not verify the oil/FFA
criterion (F-01), so a non-conforming oil lot can still earn the premium.

## Evidence matrix

| Gate | Public surface | Handler / engine mutation | Night/tick caller | Persisted truth | Observation / alert | Settlement / scoring | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|
| Contract fallback 0.8 | `get_field_status` contractSettlement | `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR = 0.8` | — | lot `contractSettlementMode`, `contractFactor` | `contractSettlement` block | harvest `contractFactor` | `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | source-verified |
| Sample grade (mycotoxin) | `get_storage_status`, sale | `mycotoxinRiskIndex` ≥ 50 → `effectiveGradeForLot` | Night/sale | `sampleGradeSuspected` | `sampleGradeSuspected` | `sample` grade / refusal | `engine/drying.ts#mycotoxinRiskIndex` | source-verified |
| Severe moisture | `sell_spot` | `elevatorMoistureDisposition` reject >15% | sale | lot moisture | enabling `dry_batch` | `ELEVATOR_REJECTED` | `tools/registry/markets-tool-sell-spot.ts` | source-verified |
| Shared sale gate | `sell_direct`, `sell_specialty`, `settle_elevator` | `assertLotSaleable` skips `unit !== 'bu'` | sale | — | — | **gap** | `engine/elevator.ts#assertLotSaleable` | source-verified |
| Identity gates | `settle_specialty` | `specialtyIdentityGates` — cleanout/isolation/offType/sku/audit | sale | `specialtyIdentity` | `IDENTITY_GATES_FAILED`, enabling `sample_lot` | refuses premium | `engine/specialty-contracts.ts#specialtyIdentityGates` | source-verified |
| Oil/FFA gate | — | no numeric oil/FFA field or gate | — | — | — | **gap** | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | source-verified |
| Spot fallback after failure | `sell_spot` | lot remains, `settledLotPriceCents` prices commodity | sale | lot | — | cash at commodity grade | `engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Residue hold | `sell_direct`/`sell_spot` | `lotSettlementGuard` residue/traceability | sale | `residueTestResult` | hold alert | refusal | `engine/lot-settlement-guard.ts#lotSettlementGuard` | source-verified |
| Double-sale / off-type | `sell_specialty` | `contract.settledLotIds` prevents settling the same lot twice | sale | contract settlement record | `ALREADY_SETTLED` | no second cash post | `tools/registry/markets-specialty.ts` | source-verified |
| State invariants | tick | `assertStateInvariants` (inventory, harvest summaries, storage) | `runTick` | full state | — | reject invalid mutation | `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Pollination-failed crop | harvest | yield ceiling scales with stand quality/pollination; zero lot is refused | harvest | lot quantity | `explain` | no phantom lot | `engine/harvest.ts#harvestToInventory` | source-verified |

## End-to-end trace

- **Contract fallback.** `sunflower` is in `CONTRACT_DISCOUNTED_CROPS`, so an
  unsigned harvest gets `contractSettlementMode = 'spot_fallback'` and the
  harvest report's `contractFactor = 0.8`; the sale still works at the 0.8×
  spot fallback instead of being a hard gate. The same block is published on
  `get_field_status` with the enabling `sign_forward_contract`.
- **Sample / mycotoxin.** The Night and sale-side `mycotoxinRiskIndex` pushes
  a warm wet lot to `sample` at index ≥ 50; `sample` lots settle only at the
  engine quote (no premium/grade floor). `assertLotSaleable` +
  `settledLotPriceCents` apply the refusal before any cash is posted.
- **Identity failure.** `settle_specialty` runs `specialtyIdentityGates`
  (approved sku, isolation, cleanout evidence, off-type tolerance, refuge,
  stewardship audit) and returns `IDENTITY_GATES_FAILED` with the failed
  gates and enabling `sample_lot` before consuming the lot. The lot remains
  sellable through `sell_spot` at the commodity grade, which is the defined
  fallback. A second specialty attempt on the same lot is refused by the
  contract's `settledLotIds`.
- **No mint.** All refusals return the input state unchanged. `harvestToInventory`
  throws for a null price/zero quantity before state write. `assertStateInvariants`
  runs from `runTick` and validates lot/inventory/harvest-summary bounds.
- **Gaps.** `assertLotSaleable` requires `lot.unit === 'bu'` for the severe
  gate, so a 25% moisture sunflower lot can be sold via `sell_direct` /
  `sell_specialty` / `settle_elevator` (F-02). The `sunflower_oil` oil/FFA
  threshold is not a numeric gate, so an off-spec lot can still pass the
  identity block and earn the premium (F-01).

## Findings (this stage)

- F-01 (High): oil/FFA specialty gate absent.
- F-02 (High): severe-moisture gate skipped on lb sunflower lots.
- F-09 (Low): `sunflower_oil` has no `allowedCropIds`.

## Stage conclusion

The unsellable path is fail-closed for the spot/elevator route and leaves the
lot intact for a commodity fallback. The two outlet-parity defects let a wet
or non-conforming oil lot reach cash that the design says it should not.

