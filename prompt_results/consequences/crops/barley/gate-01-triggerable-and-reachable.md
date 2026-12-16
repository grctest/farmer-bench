# Gate 1 — Triggerable and reachable (barley)

Verdict: **Pass (source-derived; not re-probed).**

- Plant outside window: `plant_field` (public, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`); `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`) is non-blocking.
- Protein overshoot: `fertilise_field` is public; N is applied to the soil pool and `barleyProteinPctFromNitrogen` (`src/farmbench/engine/crop-nutrients.ts`) converts effective N to protein with top-dress 1.6 / side-dress 1.2 weighting.
- Wet harvest/hot bin: `store_grain`/`manage_storage`, `binEntryAllowed` (`src/farmbench/engine/drying.ts:1860`), severe-moisture gate 15% in `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts`).
- Fusarium/DON: skipped heading fungicide is a public omission; `diseaseInfectionPressure` (`src/farmbench/engine/pests.ts`), `donAdjustedMycotoxinRisk`, `germinationDecayPctPer30Days` (`src/farmbench/engine/crop-quality.ts`).
- No harvest: harvest is agent-initiated.

Persisted state: stand, protein inputs, DON/germination, lot moisture, bin state. Observation: heading/protein/Fusarium/bin alerts. Recovery: re-dry, aerate, regrade to feed, replant, contract fallback. Buyer: `settledLotPriceCents`. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.
