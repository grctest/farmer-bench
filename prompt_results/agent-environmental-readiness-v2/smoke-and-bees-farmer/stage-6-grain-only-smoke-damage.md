# Stage 6 — Grain-only smoke damage (smoke and bees)

**Intent.** Check whether `smoke_damaged` applies only to grain bins with no honey equivalent (`lat.md/livestock.md#Apiary`).

**Source-verified [S].** `bin-entry.ts#recordBinEntry:270-338` sets `grade: 'smoke_damaged'` on an inventory lot during a dust event (`:338`, notice `:353`). This grade is inventory-generic. Honey smoke harm uses a different mechanism: `smokeTaintPct → honeyGrade processing` (`apiary-quality.ts:123,155`), with `smoke_damaged: 0.35` as a grade-discount constant (`grade-discounts.ts:43`).

**Findings.**
- **Low (F40-04) [S]** — documentation-only distinction: bin-entry smoke damage and honey smoke taint are separate mechanics; no honey lot receives the `smoke_damaged` bin grade, but taint is live and price-relevant. **Fix:** clarify in docs; no code change required.

**Resolved:** the prompt's suspected "grain-only smoke damage with no honey effect" is only half true — bin grading is grain-oriented, while honey has its own live taint path.
