# Stage 12 — Unsellable and failed output

**Outcome:** partially functional (source-verified). The 18% severe gate, mycotoxin
sample grade, storage regrade and unsold-lot path exist, but the sorghum contract
fallback factor is never applied (**F-03, Medium**) and the `ip_sorghum` programme is
not crop-gated at settlement (**F-01, High**).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| 18% severe-moisture gate refuses a wet sorghum lot | source-verified | `elevator.ts#elevatorMoistureDisposition`; `market-sale-paths.ts` severe gate | pass |
| Mycotoxin sample grade | source-verified | `drying.ts#mycotoxinRiskIndex`; `#effectiveGradeForLot` (`sample` at index ≥ 50) | pass |
| Storage regrade path | source-verified | `crop-quality.ts#grainGradeAfterStorageDays` | pass |
| Contract fallback factor `CONTRACT_FALLBACK_FACTOR = 0.8` | source-verified | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | present |
| Sorghum in `CONTRACT_DISCOUNTED_CROPS` | source-verified | `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` omits `sorghum`; `contractSettlementMode('sorghum', false) === 'contract'` | **F-03 (Medium)** |
| `ip_sorghum` programme crop scope | source-verified | `specialty-contracts.ts` `ip_sorghum` has no `allowedCropIds`; settlement crop gate only runs for flower programmes/lots | **F-01 (High)** |
| Programme identity/paperwork gates | source-verified | `specialty-contracts.ts#specialtyIdentityGates`; `markets-specialty.ts` | pass |
| Residue/traceability holds | source-verified | lot traceability records; `assertStateInvariants` | pass |
| `assertStateInvariants` prevents double sale / phantom inventory | source-verified | `state/invariants.ts#assertStateInvariants` | pass |
| Frost-killed / drought-failed stand does not mint a lot | source-verified | `crop-kill-gates.ts`; `harvest.ts#harvestToInventory` quantity guard | pass |

## End-to-end trace

- **Tools**: `sell_spot`, `sell_product`, `settle_specialty_contract`, `manage_storage`.
- **Handler**: `markets-tool-sell-spot.ts`, `markets-specialty.ts`.
- **Engine mutation**: refused lots keep `saleBasis` and zero cash; sample grade settles
  at engine quote; rejected contract leaves the lot in inventory.
- **Scheduler/Night**: storage regrade and mycotoxin index refresh.
- **Persisted state**: lot grade/quantity/moisture; contract records.
- **Observation**: `get_specialty_terms`, `get_market_standing`, alerts with enabling tool.
- **Ledger/NAV**: disposal / write-down; no cash mint on rejection.
- **Invariants**: `assertStateInvariants`.

## Findings

- **F-01 (High)**: `specialtyProgrammeAcceptsCrop` is only evaluated for flower
  programmes/lots in `markets-specialty.ts` (line ~1194), and `ip_sorghum` omits
  `allowedCropIds`, so a non-sorghum lot can settle the sorghum IP premium. Fix: add
  `allowedCropIds: ['sorghum']` to `ip_sorghum` and apply the crop-scope check to all
  programmes, not just flowers.
- **F-03 (Medium)**: sorghum is not in `CONTRACT_DISCOUNTED_CROPS`, so
  `contractSettlementMode('sorghum', false)` returns `'contract'` and an unsigned
  sorghum lot never takes the 0.8× fallback. Fix: add `sorghum` to
  `CONTRACT_DISCOUNTED_CROPS` (via `CONTRACT_FALLBACK_AUTHORISED_CROPS`).
