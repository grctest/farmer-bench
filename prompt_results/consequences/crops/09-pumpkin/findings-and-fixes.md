# Findings and fixes — pumpkin

## Severity-ranked findings

### F-PK-01 — Medium — Bruise/rough-handling has no dedicated loss symbol or clock
- File/symbol: `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (generic only; no pumpkin bruise mutation).
- Caller chain: `harvestToInventory` → `harvestQualityOverlay` → `postharvestProduceGrade` → `settledLotPriceCents` → `buildSettlementTicket`.
- Persisted before/after: bruise share is not a persisted field; before = sound lot, after = same grade (loss invisible).
- Ledger/NAV effect: no dock posts; NAV overstated for bruised lots.
- Evidence class: source-verified (absence confirmed by grep: no `pumpkinBruise*` symbol).
- Fix: add a bounded `pumpkinBruiseLossPct` consumed by `harvestQualityOverlay` and persisted on the lot; wire hand-harvest handling flag into it.
- Positive regression (P): careful hand-pick + prompt cool-hold → lower bruise share → higher grade at real labour cost; assert lot grade and NAV.
- Negative regression (N): rough handling + warm holding → bruise share persists into every outlet; assert identical dock at `processor`, `food_hub`, `direct_csa`.

### F-PK-02 — Medium — Sub-10 C chilling injury has no explicit mutation
- File/symbol: `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop` (profile exists; sub-threshold penalty not a live mutation).
- Caller chain: storage tools → `produceHoldingLoss` → `advanceStoredCropQuality` → `postharvestProduceGrade`.
- Persisted before/after: chilled lot decays only via generic holding loss, not a chilling-specific share.
- Ledger/NAV effect: chilling dock understated; NAV slightly overstated for chilled lots.
- Evidence class: source-verified.
- Fix: add a sub-10 C chilling share inside `produceHoldingLoss` for `pumpkin`, persisted on the lot.
- Positive regression (P): correct 10–14 C cool-hold → no chilling share; assert grade and holding cost.
- Negative regression (N): hold below 10 C for 7 days → chilling share persists and discounts every outlet; assert `settledLotPriceCents` dock.

### F-PK-03 — Low — No pumpkin-named unharvested-field horizon marker
- File/symbol: `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (generic resume; no named marker).
- Caller chain: year rollover → `autoResumeDecision` → next-season field state.
- Persisted before/after: failed stand persists generically, but no explicit marker names the cause.
- Ledger/NAV effect: none direct; agent friction in diagnosing legacy.
- Evidence class: source-verified.
- Fix: persist an `unharvested_pumpkin` horizon marker on field history at rollover; surface it in `observe-alerts`.
- Positive regression (P): timely hand-pick → no marker; assert clean history.
- Negative regression (N): omit harvest → marker present next season; assert marker + history pressure.

## Resolved since prior audit

- Prior F-PK-02 (no pumpkin-named frost fruit-injury grade): **resolved** — `src/farmbench/engine/crop-quality.ts#pumpkinFrostInjuryPct` plus `pumpkinFrostGradeCeiling` exist and are called from `src/farmbench/engine/crop-completion-harvest.ts` (harvest completion) and `src/farmbench/engine/observe-alerts.ts` (pre-harvest alert).
- Prior F-PK-03 (grade-discount anchor in wrong module): **resolved** — canonical `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` exists and `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` re-exports it; `settledLotPriceCents` is the single consumer.
- Prior handling/spray warning concern: **still open** — carried as a gap in gate 6, folded into F-PK-01 scope.

## Verified as current (not findings)

- Planting windows and GDD (May 10–Jun 10, optimum May 15–30, 1,100 GDD 10/32 C) match `src/farmbench/catalog/data/crops/pumpkin.json`.
- `produceHoldingProfileForCrop` / `produceHoldingLoss` are live via `src/farmbench/tools/registry/storage.ts`.
- `CONTRACT_FALLBACK_FACTOR` (0.8) and `contractSettlementMode` are live in `src/farmbench/engine/timing-curves.ts`.
- `buildSettlementTicket`, `postLedgerEntry`, `computeNav`, `assertStateInvariants`, `autoResumeDecision` all exist with live callers.
