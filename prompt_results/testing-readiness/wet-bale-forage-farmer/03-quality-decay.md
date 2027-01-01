# Quality decay

## Scope

`advanceForageNight` must downgrade the lot from persisted moisture and storage type.

## Sources

- `lat.md/crops.md#Forage enterprise` — `advanceForageNight` resolves spoilage from the stored lot.
- `lat.md/crop-operations.md#Hauling and storage` — stored lots age nightly.
- `src/farmbench/engine/forage.ts#advanceForageNight` — provenance `qualityPct` write.
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` — inventory grade and `storageLossPct` clock.

## What the code actually does

`advanceForageNight` writes the provenance lot's `qualityPct` as

```text
max(30, round(lot.qualityPct − (roll < dailyLossRate ? 1 : 0) − (heating ? 2 : 0)))
```

where `heating = lot.moisturePct >= 22` and
`dailyLossRate = FORAGE_STORAGE[storageId].monthlyLossPct / 100 / 30`.
The inventory lot's `grade` and `storageLossPct` are instead owned by
`advanceStoredCropQuality` (agronomy), which compounds the same monthly band and maps
`targetLoss > 0.05 → US No. 2`, `targetLoss > 0.12 → sample`.

## Observed state changes (seed `1`)

| Case | Nights | Provenance `qualityPct` | Inventory grade | `storageLossPct` |
|---|---|---|---|---|
| 16% moisture, field stack | 0 → 90 → 180 | 92 → 92 → 92 | US No. 1 → US No. 2 → sample | 0.04 → 0.1153 → 0.2172 |
| 16% moisture, barn | 0 → 90 → 180 | 92 → 92 → 92 | US No. 1 → US No. 1 → US No. 1 | 0.005 → 0.0149 → 0.0296 |
| 20% moisture, field | 30 → 90 | 92 → 92 | US No. 1 → US No. 2 | 0.04 → 0.1153 |
| 22% moisture (forced lot) | 5 | 90 → 80 | — | — |
| 23% moisture (forced lot) | 5 | 90 → 80 | — | — |

- The storage kind drives grade decay: after 90 nights the field lot was US No. 2 while the
  barn lot stayed US No. 1.
- The provenance `qualityPct` stayed at 92 for 180 nights in the legal bale band because
  the deterministic `−2` branch requires moisture ≥ 22 (which `baleForage` refuses) and the
  `−1` roll fires at 0.133%/night (field) / 0.0167%/night (barn), which did not hit on seed `1`.
- At 22/23% the `−2` branch does fire (90 → 80 in five nights) and `heatingRisk` is true,
  but such a lot cannot be produced by `baleForage` and is refused at sale.

## Rejection / refusal codes

- No per-night quality refusal. Quality shows at sale through `forageLotSaleBlockReason`
  (wet-lot `WET_BALING_COMBUSTION_RISK`) and `settledLotPriceCents` via `storageLossPct`.

## Score effect

The provenance `qualityPct` change has no direct settlement caller; value arrives through
the inventory lot's `valueCents`, `grade` and `storageLossPct`. Field-stack NAV was
−33,030 c versus barn at 90 nights and −61,866 c at 180 nights (see
[01-storage-kind-loss.md](01-storage-kind-loss.md)).

## Status

- Evidence class: `runtime-probed` (seed `1`) plus `source-verified`
- Outcome: **partially enforced** — the inventory lot's grade/storage-loss decays from
  storage type as documented, but `advanceForageNight`'s own provenance `qualityPct` decay is
  effectively dormant for any legally baleable moisture (finding F-02, F-03 in
  [findings-and-fixes.md](findings-and-fixes.md)).


**Post-fix (2026-12-31):** *enforced* — `advanceForageNight` now steps a lot stored above
its safe moisture band (18% for alfalfa) down 2 provenance points on a deterministic
weekly cadence, and `advanceStoredCropQuality` scales the moisture multiplier to 1.25×
above the band (1.6× at ≥22%). Seed-1 probe: a 20% field bale 92 → 84 over 30 nights.
