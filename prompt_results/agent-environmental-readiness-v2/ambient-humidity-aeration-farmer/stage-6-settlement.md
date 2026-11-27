# Stage 6 — Settlement

**Verdict: Works.** Final moisture, lot grade, quantity, fan/dryer cash and heat damage all reach delivered bushels and revenue.

**Design intent.** `lat.md/crops.md` expects moisture to affect elevator delivery; `lat.md/compliance-trade.md` expects grade discounts at sale.

**Source-verified trace (S).**
- `aerateGrainLot` (`drying.ts:1285-1340`) updates `moisturePct`, `quantity` (dry-matter conserved), `grade` and `valueCents`, posts `utilities`/`cash` fan cost, and recomputes finance cash from the ledger. `aerateStorage` adds `withAerationMetadata` and `airSource` (`tools/registry/storage.ts:996-1022`).
- Dry-batch posts `storage`/`cash` and separate fuel ledger entries, merges overflow, then stamps grade and heat damage (`tools/registry/storage.ts:871-935`).
- Sale outlets price from lot grade/quantity: `effectiveGradeForLot` (`drying.ts#effectiveGradeForLot:803`) is called in `markets.ts:742,853`, `markets-tool-sell-spot.ts:518`, `logistics.ts:1611`, `market-channels.ts:129`; `grade-discounts.ts#GRADE_DISCOUNTS` supplies the multipliers, including `heat_damaged: 0.3` and `smoke_damaged: 0.35`.

**Runtime probe (R).** No full sale invocation; discount table keys/values read from source and moisture helpers probed in stages 2–5.

**What works / gaps.** End-to-end settlement with a single grade authority. Gap: `spoilageAvoidedBu` reported by aeration (`drying.ts:1312-1319`) is informational — the avoided spoilage is realized through the lower moisture clearing `clearWetClockIfDry`, not through a separate credit, which is correct but worth stating.

**Fix.** None required for agentic readiness.
