# Stage 6: NAV agreement

**Auditor question.** Confirm computeNav and forcedLiquidationNav use consistent buckets and haircuts.

## Design claim

One bucket fold and one table must prevent basis drift.

## Source-verified evidence

`navCore` (`:745-753`) is the single fold: `assembleNav(collectRawSums(state, pricers, openingState), haircuts)`. `computeNav` passes `RAW_HAIRCUTS`; `forcedLiquidationBreakdown` passes `FORCED_LIQUIDATION_HAIRCUTS`. `scoreFarmRun` (`:968-1005`) computes both bases at opening and terminal, forces the forced basis on bankruptcy even when the caller says `completed`, and returns `openingBases`/`terminalBases` so snapshots cannot silently choose a basis.

## Runtime / artifact evidence

Seed-1 probe confirms both bases present with consistent buckets; profit −20,105,289c and hash match `docs/reference/scripted-year-baseline.json` seed 1 exactly.

## Verdict

**WORKS — verified by source and by byte-identical fixed-seed probe.**

## Fix

None.

