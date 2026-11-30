# Stage 1 — Feeder identity

**Verdict:** Fully functional. Bought-in feeders receive a valid purchase age and engine-owned opening weight; no invalid birth year or invented heavy animal path was found.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Purchase tool / age default | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (feedlot purchase age, `WEAN_MIN_AGE_DAYS`) | source-verified | pass |
| Opening weight | `src/farmbench/engine/livestock-growth.ts#FEEDLOT_PURCHASE_WEIGHT_KG:45` = 380 | source-verified | pass |
| Species canonicalization | `registry-livestock-sales.ts#canonicalSpeciesId` maps feedlot aliases | source-verified | pass |

## Complete trace

- **Exposed / reachable:** `buy_livestock` registered once with species/count/age schema; requires cash and valid seller.
- **Executed:** handler creates a herd with derived birth date and opening weight; ledger posts purchase.
- **Effective:** age/weight state-derived, not caller-forged; no heavy-animal mint path found.
- **Observable/recoverable:** herd status exposes age/weight; rejections non-destructive.
- **Settled/durable / repeatable:** purchase posts once; invariants bound herd ids/head; second batch works (wave-1 fix).
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `breedable`, `breedingSpeciesForHerd`, `rationSwitchPenalty`, `herdDiscipline`, `cattlePhaseGainFactor`. Historical stage analysis above is retained.
