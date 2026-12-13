# Storage and spoilage

Wet-holding clocks, bin mixing, silo heating and the Night shrink ledger. Result: **partially functional** (`SP-01`, `SP-02`).

Docs: [[crop-operations#Crop operations#Hauling and storage]], [[crops#Crops and soil#Crop quality and rotation memory]], [[invariants#Invariants#Invariant hub]].

## Wet holding

`src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` (809-859):

- Validates `elapsedHours` finite and non-negative.
- Ages every positive-quantity lot carrying both `wetHoldingHours` and `wetHoldingLimitHours`, throws if the sum leaves finite range, and reports the lots that crossed their limit this call.
- It does not itself charge spoilage (despite "applies any resulting spoilage" in its docstring); the charge lives in the Night pass below, which is what the prompt requires ("must age wet lots and charge spoilage even when no sale is attempted").

Caller: `src/farmbench/engine/market-system.ts:529-550` advances the clocks every phase with the phase-window hours (6/5/4/9 = 24 h/day) and emits `WET_HOLDING_LIMIT` notices on crossing. The dry-lot invariant in the hub rejects a lot that keeps a clock at safe moisture (`invariants.ts:778-795`), and `drying.ts#clearWetClockIfDry` (430-453) is the writer that clears both fields together after drying/aeration.

## Bin mixing and silo heating

- `binMixingSpoilageShare(spreadPct)` (1239-1245): finite non-negative spread; zero within the bin limit; otherwise `min(0.25, (spread - limit) × 0.04)`.
- `binMixingSpoilageLoss` (1248-1265): validates quantity, share 0..0.25 and prep multiplier; rounds and rejects a non-safe-integer extra loss.
- `binSpoilageLossBu` (1267-1284): baseline decay plus mixing, capped at the lot quantity.
- `binSpoilageLossByUnit` (1311-1332): converts root weight units through hundredweight, converts back, rejects a loss above the lot and caps at the lot.
- `siloHeatingRisk` (1050-1073): finite moisture 0..100, finite temperature, finite non-negative hours, then the grain/oilseed thresholds; `siloHeatingRiskLots` (1080-1105) applies it per lot with an explicit warm-grain assumption.
- Night: `market-system.ts:664-711` prices a heating night through `siloHeatingLossBu`, records the realized cents on the notice, and books the loss through the shared `postMarketRealizedLoss` (`:767-780`).

All of these validate inputs and clamp to the lot; no integer overflow or double-debit found inside the helpers.

## Night shrink ledger

`market-system.ts:610-758` walks inventory at Night:

- Root-weight lots are skipped because crop quality owns root decay (614-622).
- Grain/oilseed lots (and staged unstored lots with moisture) get prep-gated decay through `grainNightShrinkLoss` plus a heating loss; quantity and value are written once and the cumulative `storageLossPct` is persisted (629-757).
- `postMarketRealizedLoss` books the storage and heating losses as ledger entries (767-780).

## `SP-02` (Medium) Grain shrink is owned twice

- File/symbol: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (1218-1590), called from `agronomy.ts:2146-2153` at Night; `src/farmbench/engine/market-system.ts:610-758` at Night.
- Order: `CANONICAL_SYSTEM_ORDER` runs agronomy before markets (`tick.ts:33-50`), so the crop-quality sweep shrinks the lot, then the market pass shrinks it again from the already-reduced quantity.
- Why: the crop-quality comment at 1494-1496 says "bushel shrink is already charged once by the Night grain-shrink pass, so this sweep only ages their grade and records the loss share" - but that branch is guarded by `lot.grade === 'malting' || lot.grade === 'feed'` (1497-1505). Any other grade with a `storability` record falls through to the generic branch and executes `quantity: Math.round(lot.quantity * keep), valueCents: ...` (1575-1579). Wet barley is stamped with a storability record at harvest (`crop-completion-harvest.ts:1460-1487`) and can be regraded away from malting/feed; other crops can gain a storability record through storage seams.
- Exact fix: for every grain/oilseed lot, the crop-quality sweep should only update grade, germination and `storageLossPct` (never quantity/value); leave bushel shrink to the market pass. Root/produce/forage branches keep their owned shrink. Regression: positive - one Night on a stored grain lot with a storability record reduces quantity exactly once (market pass only); negative - the malting/feed grade path and root/produce paths are unchanged.

## `SP-01` cross-reference

Flower lots are shrunk by the flower branch of the same sweep; its 5% cap is the surviving-value finding documented in [flowers.md](flowers.md).
