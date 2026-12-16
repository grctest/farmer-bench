# Stage 4 - Mowing blackout

## What works (source-verified)

- `bloomBonusForField` checks `cutOrdinal`/`clockOrdinal` first: within 0-45 days of a cut it returns the dearth floor (0.3), regardless of crop bloom, with the note "flower strip mown with the forage: dearth rations until regrowth".
- `lastForageCutDay`/`lastForageCutYearIndex` are written by the forage enterprise (`src/farmbench/engine/forage.ts`), and `apiary-quality.ts` (lines 1169-1214) projects the blackout window and its end day.
- The colony tick passes the field's cut ordinal (`bees.ts` lines 1271-1276).

## Gaps for an agent

- **Mowing a blooming cash crop cannot stamp the blackout.** The cut stamps come only from forage cuts; a `mow_forage`/termination or cover-crop mow on a blooming field does not write `lastForageCutDay`, so the blackout is skipped (Medium - the prompt's caveat).
- The blackout is binary for 45 days, with no regrowth curve (Low).

## Fix

Stamp a generic `lastNectarCutOrdinal` on any mowing/termination operation that removes bloom (in `applyFieldOperationCompletion`), and read it in `bloomBonusForField`; grade the dearth by days since the cut.

## Verdict

**Functional for forage strips only.**
