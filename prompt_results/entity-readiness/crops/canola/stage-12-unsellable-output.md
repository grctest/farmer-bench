# Stage 12 — Unsellable and failed output

**Verdict: fully functional.** Gates E/R/X/F/O/S/P pass. Evidence class:
**source-verified**.

## Public tool / action and schema

- `sell_spot`/`sell_direct`/`settle_elevator`/specialty delivery all share
  refusal codes; `dry_batch`, `manage_storage`, residue-lab tools
  (`food-safety-residue-lab.ts`), `manage_harvest` (diversion). No caller-grade
  or caller-price field can clear a refusal.

## Evidence matrix

| Claim | Symbol / file | Evidence class |
|---|---|---|
| Severe-moisture gate & sample grade | `grain-handling.json#canola.elevator_severe_moisture_pct = 13`; `harvest.ts#harvestGrade` / `harvestGradeForCrop`, `market-sale-paths.ts#CROP_QUALITY_REFUSED_CODE`, `saleRefusalFor` (157) | source-verified |
| Mycotoxin/sprout suspicion → sample grade | `drying.ts#mycotoxinRiskIndex`/`#effectiveGradeForLot` (sample at index ≥50), `crop-quality.ts#cropQualityRefusal`, `sproutGrade` in harvest completion | source-verified |
| Specialty oil contract lost on off-type/cleanout failure | `specialty-contracts.ts#specialtyIdentityGates`/`#cleanoutComplete`/`#offTypeToleranceMet`/`#failedLotPriceCents`; `markets-specialty.ts#CAN-16` canola feed diversion on identity failure (1160–1193) | source-verified |
| Spot sale at grade haircut; hard stop rather than cash mint | `market-sale-paths.ts#settledLotPriceCents` with `GRADE_DISCOUNTS`, `#refusedSaleDisposal` (242), `UNSELLABLE_CROP_CODE`/`NO_CONTRACT_CODE` | source-verified |
| `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR = 0.8` | `timing-curves.ts#contractSettlementMode` (1102), `#CONTRACT_FALLBACK_FACTOR = 0.8` (1111), `#finalPlantingCoverage`; live in `crop-completion-harvest.ts` (955–961), `crop-zone-commit.ts` (542–544), `market-sale-paths.ts#contractFallbackPriceCents` | source-verified |
| Residue-test / traceability holds | `food-safety.ts` lot holds, `food-safety-residue-lab.ts` once-only screen, `state/invariants-extra.ts` | source-verified |
| `assertStateInvariants` prevents double sale / phantom inventory | `state/invariants.ts#assertStateInvariants`, ledger balance (`ledger.ts#assertLedgerBalanced`), `harvest.ts#harvestToInventory` single mint choke point | source-verified |
| Specialty identity gates cannot be bypassed by caller label | `specialty-contracts.ts#specialtyIdentityGates` reads persisted evidence (cleanout hours, isolation, off-type sample, documents, approved SKU), ignores caller `programmeId`/`passedSpec`; `market-system.ts` (1599) and `markets-specialty.ts` gate settlement | source-verified |
| Crusting/pollination-failed crop handled without phantom inventory | failed stand → `REPLANT_REQUIRED`/terminate path (`registry-work-order-planting.ts`, `registry-work-orders.ts#createTerminateWorkOrder`), no lot minted; `growingCropValueCents` returns zero for failed stand | source-verified |

## Complete trace

- **Registration/availability:** refusal codes are canonical tool result codes
  (`tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`), exposed to agents for recovery.
- **Handler → engine mutation:** refusal paths leave lot and cash unchanged and
  return a specific code + enabling tool; disposal/diversion posts a balanced
  write-down, never mints cash.
- **Scheduler/Night:** Night grade aging/quality refusal stamping; residue holds
  checked at every sale outlet.
- **Persisted state/invariants:** lot grade/holds, inventory, ledger, receipts;
  invariants and once-keys bound all writes.
- **Observation/alert:** refusal codes, sample-grade suspicion, contract
  deadlines (`namedDeadlines`), diversion hint.
- **Ledger/NAV:** write-downs/fees posted; refused lot stays in inventory at
  haircut value or is disposed at published cost — never as full-price cash.
- **Repeatability:** replay cannot re-sell or re-mint a consumed/rejected lot.

No open finding unique to this stage.
