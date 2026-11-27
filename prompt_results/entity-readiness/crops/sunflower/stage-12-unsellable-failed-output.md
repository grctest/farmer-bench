# Stage 12 — Unsellable and failed output (`sunflower`)

**Stage verdict: Partially functional.** The generic no-cash-mint guards are
live; the oilseed-specific failure branches (severe-moisture rejection,
mycotoxin sample grade, specialty identity hold, no-buyer fallback) are
unreachable or inapplicable for a sunflower lot.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Severe-moisture rejection / drying fallback | `markets-tool-sell-spot.ts:304-327` gate requires `lot.unit === 'bu'`; sunflower `'lb'` bypasses | source-verified | Effective | **fail — SF-02** |
| Mycotoxin → sample grade | `mycotoxinRiskIndex` `drying.ts:565-585` needs `storageHours>0`; sunflower lot has no `wetHoldingHours`, `markets-tool-sell-spot.ts:388` uses `??0` → index 0 | source-verified | Effective | **fail — SF-01/SF-02** |
| Sample-grade on long storage | `grainGradeAfterStorageDays` `crop-quality.ts:900-919`; called via `advanceStoredCropQuality:500` only for lots with `storageQuality` (harvest never stamps for sunflower) | source-verified | Effective | **fail — SF-01** |
| Specialty oil identity gates / off-type hold | `specialty-contracts.ts:760-823` `specialtyIdentityGates`, `:293` `failedLotPriceCents`; no sunflower programme in `:584-693`; `sample_lot` at `markets-specialty.ts:579` cannot select it | source-verified | Reachable | **fail — SF-04** |
| Residue-test / traceability holds | `food-safety.ts:119` `residueTestOutcome`, `:241`; `verification.ts:527-571` traceability credit; PHI violation → `sample` grade at `crop-completion.ts:1168` | source-verified | Effective | partial (PHI live, crop residue-test gate advisory) |
| `contractSettlementMode` + `CONTRACT_FALLBACK_FACTOR = 0.8` | `timing-curves.ts:810-822`; `CONTRACT_GATED_CROPS` `:798-802` excludes sunflower, so `contractSettlementMode('sunflower', …)` always `'contract'` (factor 1) | source-verified | Effective | **partial — SF-04** |
| `assertStateInvariants` prevents double sale / cash mint | `state/invariants.ts` ledger cash = `finance.cashCents`, safe-integer quantities, deferred-contract status; `sellSpotLot` consumes inventory `:719` and caps price at 2× quote (`markets.ts:698-705`); caller price rejected `markets-tool-sell-spot.ts:123-135` | source-verified | Settled | pass |
| Pollination-failed crop handled without phantom inventory | stand failure produced by `timing-curves.ts#crustingStandFactor`/`frostKillFactor`; harvest completion requires a mature stand and a bound work order; `harvestToInventory` requires non-negative quantity and safe cents (`harvest.ts:418-459`) | source-verified | Effective | pass |
| Hard stop when nothing can be sold | `sellSpotLot` rejects missing/insufficient lot (`markets.ts:687-696`) and non-positive proceeds (`:707-709`) with specific codes; no cash mint | source-verified | Recoverable | pass |

## Full trace

- **Public tool/action + exact schema.** `sell_spot` (`markets-tool-sell-spot.ts`),
  `settle_elevator`/`haul_load` (`tools/registry/logistics.ts`),
  `sign_specialty_contract`/`sample_lot`/`settle_specialty_contract`
  (`markets-specialty.ts:353,579,762`), `manage_storage action:dry_batch`
  (`storage.ts:1018`), `claim_crop_loss`/insurance tools, `get_observation`.
- **Registration / availability.** `TOOL_REGISTRY` `registry.ts:380-429`;
  uniqueness `:432-441`; `availableToolsForState` `:498-517`;
  `providerVisibleTools` `:520-522`. All above are registered/visible; the
  specialty ones have no sunflower authority row (SF-04).
- **validateToolArgs / normalizeToolArgKeys.** `dispatcher.ts:1169/1387`;
  specialty required args `fieldId|field_id|lotId|lot_id` and `distanceM`
  (`registry.ts:301-304`) for `record_isolation`, `contractId`+`document` for
  `file_specialty_document` (`:305-308`).
- **invokeTool → handler.** `dispatcher.ts:798/881`; spot handler
  `markets-tool-sell-spot.ts:279-678`; specialty handlers
  `markets-specialty.ts`; insurance `tools/registry/insurance.ts:269+`.
- **Engine mutation.** On rejection: no state change (handlers return `code`
  before mutation); on success: inventory decrement + cash/receivable posting.
  Specialty gates persist `specialtyIdentity` on field/lot
  (`specialty-contracts.ts:17-33`) only when a programme row exists.
- **Scheduler / Night caller.** `market-system.ts:254-262` Night contract/
  delivery settlement; `finance-system.ts` Night insurance indemnity posting;
  `tick.ts#runTick`.
- **Persisted state + invariants.** `InventoryLotState` grade/moisture/
  specialtyIdentity, `workOrders`, `buyerStanding`, ledger; invariant hub
  `state/invariants.ts` with per-domain split (`lat.md/invariants.md:11-34`).
- **Observation / alert.** Rejection codes are specific and include
  `enablingTool` (`markets-tool-sell-spot.ts:313-325`; `markets-specialty.ts:707,1001`);
  `observe-alerts.ts:1506` maps `SILO_HEATING` → `manage_storage` (never
  emitted for sunflower).
- **Ledger / NAV settlement.** No mutation on rejection; success posts once
  through `sellSpotLot`; `scoreFarmRun` reads the resulting cash/inventory.
- **Evidence class.** All source-verified; no runtime probe.

## Notable gaps

- **SF-02 / SF-01 (High/Critical):** the two most important failure branches
  for an oilseed (wet-lot rejection and spoilage sample grade) cannot fire on
  a pounds-denominated sunflower lot.
- **SF-04 (High):** no specialty oil contract means the advertised premium
  forfeiture/fallback ladder has nothing to operate on; `CONTRACT_FALLBACK_FACTOR`
  is also inapplicable to sunflower.
