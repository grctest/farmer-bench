# Verification — barley

## Evidence & method

- **Source-verified only.** Every claim in this report is derived from reading current `src/`, `lat.md/` docs and catalog JSON on 2026-12-29.
- **No runtime probe** was authorized or run. No tests, lint, typecheck, `lat check`, full checks, or live providers were executed.
- **No seeded run** was executed, so no realized cash, receivable or NAV figures are reported. The economic result is **Not verifiable**.

## Source-derived checks (arithmetic from current source)

`barleyProteinPctFromNitrogen` (`src/farmbench/engine/crop-nutrients.ts`): `protein = 9.5 + (effectiveN − 60) × 0.022`, clamped 7–16 %, default soil N supply 20 lb/ac, timing uplift 1.6 top-dress / 1.2 side-dress / 1.0 pre-plant. Derived values:

| N program (soil supply 20) | effectiveN | protein % | Malting band (9–12.5) |
|---|---|---|---|
| 0 lb/ac pre-plant | 20 | 8.62 | Below band → feed |
| 60 lb/ac pre-plant | 80 | 9.94 | In band |
| 100 lb/ac pre-plant | 120 | 10.82 | In band |
| 160 lb/ac pre-plant | 180 | 12.14 | In band |
| 177 lb/ac pre-plant | 197 | 12.51 | Above band → feed |
| 110 lb/ac top-dress | 196 | 12.49 | In band (edge) |
| 120 lb/ac top-dress | 212 | 12.84 | Above band → feed |

Published malting gates (`crop-quality.ts`): band 9–12.5 %, moisture ≤13.5 %, germination ≥95 %, DON risk ≥50 → reject to `sample`. Feed value factor `clamp(0.65 + quality × 0.15, 0.65, 0.8)`; malting value factor `clamp(1 + (11 − |protein − 11|) × 0.01, 0.95, 1.08)`. Premium 150 c/bu (`MALTING_PREMIUM_CENTS_PER_BU`), feed discount 40 c/bu (`MALTING_FEED_DISCOUNT_CENTS_PER_BU`).

Germination decay (`germinationDecayPctPer30Days`): 12 pp/30 d wet+overheated, 5 pp/30 d either, 1 pp/30 d dry/cool, floored at 0 by `decayedGerminationPct`. Grade aging (`grainGradeAfterStorageDays`, `storage_sensitive` barley ×1.5): malting → feed at 180 effective days (120 calendar), → sample at 365 effective (~243 calendar).

## Replay / duplicate-post checks (source, not run)

- `elevatorSettlementTicketId` replay key persisted in `elevator.settlements`; a retry echoing the lot or the issued `ticketId` hits `ALREADY_SETTLED` before any ledger write (`registry/logistics.ts`).
- Partial settlement adds the settled bushels and a per-lot/day index to the replay key.
- Drying is `dryerBatchOnceKey`-guarded; `dryGrainLot` resets the storage ordinal once per batch.
- `postLedgerEntry` is the single ledger writer; `computeNav` is a pure valuation.

## Year-boundary assertions (source)

- No `cropStand` clear at day 365 in `advanceFieldCrop` (only a perennial stand at the end of its life clears).
- `fieldHistory`, `field.residueKgHa`, `soil`, `plowRequiredNext`, `field.proteinInputs` all persist.
- `writeCarryOverFieldMarker` is called at planting and year boundary but is a no-op for barley because `UNHARVESTED_HISTORY_MARKERS` lacks a barley entry (F4).
- `field.proteinInputs` is never cleared, so next year's harvest reads it (F3).

## Not re-probed (explicit)

- Weather-dependent outcomes (flowering heat days, crusting events, DON pressure from leaf wetness) are bounded from code paths only; they were **not** observed in a seeded run.
- Zone / `realism_v1` seams were inspected as source; no realism run was executed.
- Seed 2/3 and 730-day runs were not executed.

## Reconciliation note

The catalog/harvest spec is **9–12.5 %** (`MALTING_PROTEIN_BAND_PCT`, `maltingBarleyQuality`, `specialty-contracts`, `get_field_status` band). The older handoff prose citing 11.5–13.5 % is stale and is reconciled to 9–12.5 %, not averaged.
