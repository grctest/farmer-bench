# Gate 2 — Immediate and stateful (alfalfa)

Verdict: **supported**.

## Trace tuple

- Public action: seed, cut, bale, store, sell.
- Handler/mutation: `crop-completion.ts#applyPlantCompletion` writes the perennial stand
  (`valuation.kind: 'perennial'`, 4-year life, 4 cuts/year); a cut writes the lot and resets the
  stand (`crop-completion-harvest.ts:200-216`: stage planted, gdd 0, `cutIndex + 1`,
  quality history reset) instead of destroying it; `baleForage` mints the hay lot;
  `advanceForageNight` updates curing/spoilage.
- Persisted before/after: no stand → perennial stand; uncut → cut lot + regrown stand; wet bale →
  `combustionRiskPct` stamped.
- Scheduler/Night: forage curing/spoilage/combustion; agronomy daily quality.
- Observation: cut index, stand age, bale moisture.
- Ledger/NAV: seed/cut/bale costs; lot and perennial stand value.
- Exact symbols: `applyPlantCompletion`, `beginForageCut`, `baleForage`.
- Evidence class: **source-verified**.

Each chain's first effect is persisted. Runtime persistence was not re-probed.
