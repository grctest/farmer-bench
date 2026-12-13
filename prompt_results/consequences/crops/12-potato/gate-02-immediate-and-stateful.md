# Gate 2 — Immediate and stateful (potato)

Verdict: **supported**.

## Trace tuple

- Public action: plant, spray, harvest, store.
- Handler/mutation: `crop-completion.ts#applyPlantCompletion` writes the potato stand (GDD target
  1350, 7.2/29 °C); `agronomy.ts:1515-1525` writes `field.cropQuality.blightPressure` at Night;
  `crop-quality.ts:917-949` (`harvestQualityOverlay`) writes the lot `grade` and
  `storageQuality.storability/curingDays`; `crop-completion-harvest.ts:1132-1141` writes
  `bruisePct`; `:1306,1399` persist it on the lot; `:231` writes `plowRequiredNext`.
- Persisted before/after: no stand → stand; blight pressure 0 → measured; no lot → graded lot with
  cure record.
- Scheduler/Night: `advanceStoredCropQuality` updates `cellarRotPct` and `storageLossPct`.
- Observation: cure forecast and holding alerts read the same persisted fields.
- Ledger/NAV: seed, spray, fuel, cure and freight costs; lot book value in NAV.
- Exact symbols: `potatoCureOutcome`, `potatoCellarRotSharePct`, `advanceStoredCropQuality`.
- Evidence class: **source-verified**.

Each chain's first material effect is a persisted mutation, not a notice. Runtime persistence not
re-probed.
