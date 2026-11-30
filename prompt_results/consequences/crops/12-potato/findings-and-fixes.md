# Findings and fixes — potato

## Severity-ranked findings

### F-PO-01 — High — Bruise-grade consumer missing for rough handling
- File/symbol: `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (generic only; no potato bruise mutation).
- Caller chain: `harvestToInventory` → `harvestQualityOverlay` → `postharvestProduceGrade` → `settledLotPriceCents` → `buildSettlementTicket`.
- Persisted before/after: bruise share not a persisted field; rough-digger lot keeps generic grade.
- Ledger/NAV effect: bruise dock missing; NAV overstated for bruised lots.
- Evidence class: source-verified (absence confirmed by grep: no `potatoBruise*` symbol).
- Fix: add a bounded potato bruise-loss share (digger type + stone state inputs), persisted on the lot and consumed by `harvestQualityOverlay` and the cellar multiplier.
- Positive regression (P): scoped `potato_harvester_2row` + careful dig + full cure → low bruise → higher grade at real machine/labour cost; assert grade and NAV.
- Negative regression (N): generic digger + stone ground → bruise persists into `rootCellarConditionMultiplier` and every outlet; assert identical dock at `processor`, `food_hub`, `direct_csa`.

### F-PO-02 — Medium — Warm/wet cellar rot-clock wiring incomplete
- File/symbol: `src/farmbench/engine/crop-quality.ts#rootCellarConditionMultiplier` (multiplier live; explicit per-30-day rot clock for potato not bean-explicit).
- Caller chain: cellar tools → `advanceStoredCropQuality` → `postharvestProduceGrade` → `settledLotPriceCents`.
- Persisted before/after: cellar condition degrades generically; potato 1–12% clock not lot-explicit.
- Ledger/NAV effect: warm/wet dock may be understated.
- Evidence class: source-verified.
- Fix: persist a potato cellar rot-clock share driven by `rootHoldingDays('potato')` and temperature/RH, consumed by the cellar multiplier.
- Positive regression (P): full cure + 4–10 C cool cellar → low rot share; assert grade, cellar cost, NAV.
- Negative regression (N): skipped cure + warm/wet hold → rot share discounts every outlet; assert ticket cents.

### F-PO-03 — Medium — Mandatory next-season plow obligation not carried
- File/symbol: `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (generic resume; no plow mandate).
- Caller chain: rollover → `autoResumeDecision` → next-season field state (no plow gate found).
- Persisted before/after: potato legacy persists generically; plow requirement not a persisted obligation.
- Ledger/NAV effect: none direct; rotation-compliance friction.
- Evidence class: source-verified (absence confirmed by grep: no `potatoPlow*`/`mandatoryPlow*` symbol).
- Fix: persist a `potato_plow_due` obligation at rollover after a potato season; gate next planting on paid plow.
- Positive regression (P): timely plow → obligation cleared; assert field state and tillage cost.
- Negative regression (N): skip plow → planting gated/penalized next season; assert obligation + pressure.

### F-PO-04 — Low — Solanaceous blight-spray schedule generic, not potato-bound
- File/symbol: `src/farmbench/engine/crop-quality.ts#potatoBlightPressure` (live) with no potato-bound spray-window alert.
- Caller chain: pressure → `agronomy.ts` → `observe-alerts` (generic).
- Evidence class: source-verified.
- Fix: add a potato-bound blight spray-window alert naming field id, deadline and enabling spray tool.
- Positive regression (P): timely sprays → lower pressure → grade kept; assert pressure, grade, spray cost.
- Negative regression (N): skip sprays after solanaceous predecessor → full successor pressure at every buyer; assert dock.

## Resolved since prior audit

- Prior PO-H2 concern (cellar rot wiring): **partially resolved** — `rootCellarConditionMultiplier` and `rootHoldingDays('potato')` are live with callers in `crop-quality.ts`; lot-explicit rot clock remains as F-PO-02.
- Prior PO-M1 (solanaceous schedule generic): **wiring confirmed live** — `solanaceousSuccessorPressure` called from `crop-completion-harvest.ts`, `potatoBlightPressure` from `agronomy.ts`; bound alert remains as F-PO-04.
- Prior PO-M2/L1 (grade matrix, holding life generic): **confirmed live-generic** — single `postharvestProduceGrade` → `GRADE_DISCOUNTS` → `settledLotPriceCents` path serves all outlets; potato-explicit matrix remains F-PO-01/F-PO-02 scope.

## Verified as current (not findings)

- Catalog windows/GDD/flags match `src/farmbench/catalog/data/crops/potato.json`.
- `headerCoversCrop` / `checkMachineConfigure` live in `machinery.ts` with scheduler + tool callers.
- `potatoCureOutcome` / `potatoFieldCureForecast` live with callers in `crop-quality.ts`.
- `CONTRACT_GATED_CROPS`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `contaminationDowngrade` all live.
