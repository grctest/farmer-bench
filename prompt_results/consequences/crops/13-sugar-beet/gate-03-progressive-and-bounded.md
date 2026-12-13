# Gate 3 — Progressive and bounded (sugar beet)

Verdict: **supported** for the shape; **partial** for condition provenance.

## Trace tuple

- Public action: hold a lot in a clamp, declare conditions, protect it.
- Handler: `crop-quality.ts#advanceStoredCropQuality` (root branch `:1414-1588`), sugar/tare
  update `:1540-1573`, `#sugarBeetStorability` (`:544`).
- Engine mutation: monthly storage loss `(1 − storability) × 30` clamped 0.01–0.6 × clamp
  multiplier × structure condition × ventilation (`:1459-1467`); sugar −0.015/day and tare
  +0.01/day for up to 90 elapsed days, scaled by the clamp multiplier (`:1547-1557`); lot
  quantity `Math.round`.
- Bounds: storage loss 0.95, sugar 11–21%, tare 4–20%, value factor 0.75–1.2.
- Persistence: `storageLossPct` monotone; sugar falls / tare rises as an absolute function of
  elapsed days (not compounded twice).
- Observation: clamp status and sugar/tare view.
- Recovery: `protectClampLot` +0.1 storability (0.95 cap), paid 1,200¢ once.
- Ledger/NAV: Night storage debit; lot value falls.
- Exact symbols: `advanceStoredCropQuality`, `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`
  (`crop-quality.ts:266-273`).
- Evidence class: **source-verified**.

## Condition provenance gap

The clamp multiplier is 1 for `protected`, 1.8 warm, 2.4 wet, 3 frozen. But `store_root_crop`
defaults `clampCondition` to `protected` when the caller says nothing
(`storage.ts:2841-2847`), so an unprotected clamp is priced as protected unless the agent
explicitly volunteers a worse condition. See SB-2. The decay itself is bounded and monotone.
