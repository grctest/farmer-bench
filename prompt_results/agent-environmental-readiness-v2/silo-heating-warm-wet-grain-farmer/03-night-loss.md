# Stage 3 — Night loss: does the Night pass debit bushels once per affected night rather than only emitting a risk alert?

**Question (prompt §3.3):** does `siloHeatingLossBu` debit bushels once per affected night
rather than only emitting a risk alert?

**Answer: yes — this is a real bushel and value settlement, not a notice-only result.**
The notice and the loss are driven by the *same* `heating` boolean, so they cannot disagree.

## What works

- `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_LOSS_RATE_PER_DAY = 0.002` (1130)
  and `#siloHeatingLossBu` (1133–1140), which wraps `grainQualityDecayBu` — the shared
  compound-decay formula.
- The Night block in `src/farmbench/engine/market-system.ts#createMarketSystem` (559–775):
  - Computes `wetBin = lot.wetHoldingLimitHours !== undefined` and
    `heating = wetBin && typeof lot.moisturePct === 'number' && siloHeatingRisk(...)`
    (653–662).
  - Debits real bushels: `heatingLossBu = heating ? siloHeatingLossBu(lot.quantity, 1,
    SILO_HEATING_LOSS_RATE_PER_DAY, prepMultiplier) : 0` and
    `quantity = Math.max(0, lot.quantity - loss - heatingLossBu)` (675–683). `prepMultiplier`
    is the bin-prep/failed-structure multiplier, so a fresh-prepped bin cuts the loss.
  - Haircuts value: `valueCents = Math.round(quantity * unitValueCents)` (701) and folds the
    heating share into grade aging (703–716) and the persisted `storageLossPct`
    (722–736, using `(loss + heatingLossBu) / lot.quantity`).
  - Posts a **balanced ledger entry**: `postMarketRealizedLoss(next, clock, 'heating',
    heatingLossCents, 'inventory')` (763–769). `postMarketRealizedLoss` (143–171) debits
    `losses` and credits `inventory`, and `marketRealizedLossObservation` (173–204)
    exposes `heatingLossCents` in the realized-loss readout. No cents are invented.
  - Emits one notice per affected lot per night: `id: NOTICE-SILO-HEATING-<year>-<day>-<lotId>`,
    `code: 'SILO_HEATING'`, `realizedLossCents`, and `enablingTool: 'manage_storage'`
    (690–699), appended once at 770–775.
- **Notice and loss cannot disagree:** both are guarded by the same `heating` computed at
  654–662; the notice is only pushed inside `if (heating)` at 688. The event proposal
  derives its gate from the same constants (stage 2).
- `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` maps `SILO_HEATING →
  manage_storage` (4445), so an agent can act on the notice.

## What is broken or missing for the agent

- **Wet-bin gate is silent in observation.** The Night loss requires
  `wetHoldingLimitHours !== undefined` (653), whereas
  `drying.ts#grainStorageRiskReadout` computes the observation flag without that gate
  (1795–1797). In practice both are stamped together (`advanceWetHoldingClocks` in
  storage-logistics.ts requires both fields; 796–839), so no real disagreement occurs today
  — but the two predicates are not structurally identical. This is the seam the prompt asks
  about; it is currently safe by shared stamping, not by shared code.
- **Flat rate above a boolean gate.** The loss is exactly 0.2% of the lot per night
  whenever the three-way AND fires, regardless of how far the lot exceeds the thresholds.
  A marginally wet lot and a severely overheating lot lose the same fraction. This is a
  provisional calibration (marked estimate/low in the constant's doc), not a blocker.
- **No per-night "already charged" stamp beyond the clock coordinate.** The notice id is
  day-scoped, so it is unique per night; a replay of the same night re-derives rather than
  double-posts because the inventory quantity and ledger are replaced from the same
  pre-night state (idempotent by state identity). This is sound, but relies on the
  immutable-state discipline rather than an explicit once-key.

## Fix (file/symbol level)

1. Make the observation and Night predicates share one helper: export a
   `siloHeatingVerdict(lot, grainTemperatureC)` from storage-logistics that encapsulates
   the wet-bin gate, and call it from both `market-system.ts#createMarketSystem` and
   `drying.ts#grainStorageRiskReadout`.
2. (Low) If calibration warrants, scale `SILO_HEATING_LOSS_RATE_PER_DAY` by exceedance of
   the moisture/temperature/holding thresholds inside `siloHeatingLossBu` rather than a
   flat rate, and move the rate to a catalog-backed constant.

## Design-doc anchors

- `lat.md/finance.md#Ledger` / `lat.md/finance-night.md` — the heating posting is a normal
  balanced ledger entry in an ordered night chain, so it reaches NAV and cash.
- `lat.md/scoring.md#NAV and outcomes` — inventory value (and therefore NAV) carries the
  haircut; the heating loss is not a cosmetic flag.
- `lat.md/crop-operations.md#Hauling and storage` — "heating contagion and bale spread
  settle at Night"; verified with the realized-loss posting.
