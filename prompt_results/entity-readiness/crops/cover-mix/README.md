# cover_mix - FarmBench individual-entity readiness audit

Entity: `cover_mix` ("Cover crop mixes (crimson clover / rye / radish)").
Prompt: `prompts/plan-prompt/crops-15-cover-mix.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: the crop is the only interseed-allowed crop, has a null
  yield and base price, a 38 lb/ac N credit and a 5,000c/ac soil-service credit
  that is summed once per field-year from ledger memo keys, and no saleable grain
  lot is minted for `cover_crop`.
- Economic viability: **not established**; the service credit is a book credit,
  not a market sale.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog, discovery | fully functional |
| 2 | Site and soil | fully functional |
| 3 | Nutrition | fully functional |
| 4 | Weather and climate | fully functional |
| 5 | Management practices | fully functional |
| 6 | Planting calendar | fully functional |
| 7 | Growth and monitoring | fully functional |
| 8 | Termination timing | fully functional |
| 9 | Termination execution / "grading" | fully functional |
| 10 | Service economics | fully functional |
| 11 | Storage / residue | fully functional |
| 12 | Unsellable by design | fully functional |
| 13 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/cover_mix.json`: three seed rows 70/16/7 lb/ac,
  0.6 stand, `yield_ceiling: null`, `base_price: null`,
  `nitrogen_credit_lb_ac: 38`, `soil_service_credit_cents_ac: 5000`,
  `interseed_allowed: true`.
- `src/farmbench/engine/scoring.ts#soilServiceCreditCents` dedupes service-credit
  postings by memo (`<memo>: <fieldId> year <year>`), so a replay cannot mint a
  second credit.
