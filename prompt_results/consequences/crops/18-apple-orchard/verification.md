# Verification — apple orchard

## Fixed evidence setup
seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`; horizon `365` (`730` for bearing/removal); `realism_v1` where weather matters.

## Runtime status
**Not re-probed.** No probe/tests/lint/typecheck/lat CLI/providers.

## Queries / reads used
- Read `engine/perennial-blocks.ts` (85–244, 431–550, 855–1129, 1193–1262, 1275–1394).
- Single-term greps: `PERENNIAL_PROFILES`, `perennialBlockFactor`, `FRUIT_REFUSED_GRADES`, `lienSaleGuard`, `NOT_BEARING`, `pruneBlock`, `thinFruit`, `recordBlockDiseasePressure`, `removeBlock`.
- `grep apple` in `water-rights.ts`, `crop-quality.ts`.

## Verified
- Apple profile facts match the prompt (label, 900 chill, dormancy 350–70, thin 100–160, bearing 4, biennial 0.18, load 65, costs, yield/price).
- Care windows, once-per-year guards, paid ledger postings.
- `perennialBlockFactor` terms and 0.6–1.2 clamp.
- Bearing gate; harvest lot + yield history + skipped markers.
- Sale refusal, lien guard, instant-sale guard, resale-basis salvage.

## Could not verify
- Full dispatcher success (no probe).
- Owner-hour cap interaction with the scheduler (not re-read).
- Structure nightly wear arithmetic.

## Note on tooling
The `grep` tool returned inconsistent results for long alternation patterns; verification used single-term greps and direct reads.

## Evidence-class summary
source-verified: majority. committed-artifact: catalog/lat.md. runtime-probed: none. historical: none relied on.

## Enhancement pass (2026-12-08)

### Re-verified against current source
- Apple profile facts and all cited care/factor/harvest/sale/removal symbols still resolve at the cited lines or their current owners (`perennial-blocks.ts:86-101`, `:431-475`, `:478-521`, `:850-990`, `:1001-1124`, `:1193-1272`, `:1275-1318`).
- `winterInjuryStampedField` (`perennial-blocks.ts:672-689`) is called from `agronomy.ts:1315-1320` - the frost stamp is live.
- `recordBlockSkippedYear` (`:773-815`) and `recordBlockDiseasePressure` (`:702-724`) have no caller in `src/farmbench` (grep: definition only) - both seams remain dead.
- `ROTATION_PATHOGEN_HOST_GROUPS.apple` at `crop-quality.ts:1635`; hardiness `water-rights.ts:1177`, provisional list `:1194`; health factor `crop-quality.ts:2534-2540`.
- Structure wear `structure-wear-night.ts:21-31` → condition 94 after 365 days; NAV buckets `scoring.ts:584-590,798-820`.
- New issues re-derived: `sell_structure` occupancy (`registry/structures.ts:51-119`), removal salvage/zero posting (`perennial-blocks.ts:1213,1236-1248`; `ledger.ts:565-569`), lien guard absence, crop-load writer inventory, `nextTool`, wrap-window `nextOpenYearIndex`.

### Could not verify
- Any runtime path: **runtime behaviour not re-probed** (no dispatcher probe authorized; no tests/lint/typecheck/lat CLI/providers run).
- The exact seed-42 noise draw (`perennial-blocks.ts:1309-1316`); lot values above are nominal.

### Queries used (read/grep/glob only)
`recordBlockSkippedYear`, `recordBlockDiseasePressure`, `winterInjuryStampedField`, `recordBlockWinterInjury`, `orchardReplantSuccessorPressure`, `perennialBlockHealthFactor`, `blockStructureId`, `cropLoadPct`, `lastPruneYearIndex|lastThinYearIndex`, `nextOpenYearIndex`, `sell_structure`, `structureNavBasisCents|perennial:`, `perennialBlock` in `crop-completion.ts` and `field-work.ts`; reads of `perennial-blocks.ts` (full), `registry/perennial-blocks.ts` (full), `crop-quality.ts:1600-1712,2515-2559`, `water-rights.ts:1155-1209`, `agronomy.ts:1290-1344,1745-1784`, `scoring.ts:255-395,560-769,770-839,1180-1239`, `structures.ts:40-299`, `ledger.ts:100-229,540-570`, `machinery.ts:455-554`, `structure-wear-night.ts`, `clock.ts`, `field-state.ts:150-330`, `invariants-extra.ts:460-529`, `schemas.ts:30-69`, `observe-alerts.ts:995-1049,3028-3052`, `field-work.ts:265-319`, `lender.ts:760-859`.

### Evidence-class summary (enhancement pass)
| Class | Material claims |
|---|---|
| source-verified | all dispositions and new findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 relied on |
