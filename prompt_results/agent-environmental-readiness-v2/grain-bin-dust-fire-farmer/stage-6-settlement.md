# Stage 6 — Settlement

**Verdict: works.** Dust loss, smoke-damaged grade, sample grade and nightly spoilage all reach bushels, ledger and revenue; the damaged grade is now preserved. **[source-verified]**

**Design intent.** `lat.md/compliance-trade.md` expects smoke damage and mycotoxin limits to change delivered value, not just warn.

**Current source trace.**
- `recordBinEntry` (`bin-entry.ts:314-341`) posts `losses`/`inventory` and mutates lot `quantity`, `valueCents`, `grade`; sale paths price from lot grade and quantity.
- `grade-discounts.ts#GRADE_DISCOUNTS` is the single table (`smoke_damaged: 0.35` at :43, `sample: 0.15`); `elevator.ts` and `market-sale-paths.ts` alias it.
- `effectiveGradeForLot` (`drying.ts:803-818`) returns `lot.grade` when set, so smoke damage survives to sale. `crop-quality.ts#grainGradeAfterDrying` (1837-1842) returns the grade unchanged unless it is `high_moisture`, and `aerateGrainLot` uses it at `drying.ts:1294-1331`.

**Runtime probe.** Discount keys/values read from source; no full sale invocation (`bun` unavailable). **[source-verified]**

**What works / gaps.** End-to-end settlement with one price authority and a persistent damage mark. No agentic blocker remains on this stage.

**Resolved since prior run.** The prior finding "`smoke_damaged` grade can be overwritten by later drying/regrading" no longer reproduces: both drying and aeration preserve non-`high_moisture` grades, and `effectiveGradeForLot` reads the stored grade. **[source-verified]**

**Fix.** None required.
