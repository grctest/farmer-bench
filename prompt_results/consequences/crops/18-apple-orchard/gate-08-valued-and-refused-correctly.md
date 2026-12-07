# Gate 8 — Valued and refused correctly

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

- Harvest lot value `quantityLb × priceCentsPerLb × gradeFactor` with grade from
  `qualityFactor` (US No.1 ≥0.85, US No.2 ≥0.7, else `sample`) (`:900-910`).
- Sale settles at the lot's book value (`revenueCents = lot.valueCents`,
  `:1070`), not a caller price.
- Refusal: `sample` lots refused (`FRUIT_REFUSED_GRADES`, `:1055`), with a
  paid `disposePerennialFruitLot` exit (`:1127`).
- Lien: `SALE_REQUIRES_LIEN_RELEASE` (`:1060`).
- Instant-sale basis enforced: relabelled cooled lot refused
  (`FRUIT_INSTANT_SALE_ONLY_CODE`, `:1050`).
- Block salvage uses the depreciated structure resale, not establishment cost
  (`:1213`).

No caller label upgrades a lot. **Verdict: pass (source-verified).**
