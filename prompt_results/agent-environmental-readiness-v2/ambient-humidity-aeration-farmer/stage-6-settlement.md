# Stage 6 — Settlement

**Verdict: works.** Final moisture, lot grade, quantity, fan/dryer cash and heat damage all reach delivered bushels and revenue. **[source-verified]**

**Design intent.** `lat.md/crops.md` expects moisture to affect elevator delivery; `lat.md/compliance-trade.md` expects grade discounts at sale.

**Current source trace.**
- `aerateGrainLot` (`drying.ts:1285-1340`) updates `moisturePct`, `quantity`, `grade`, `valueCents`, posts `utilities`/`cash` fan cost and recomputes finance cash from the ledger; `aerateStorage` adds metadata and `airSource` (`registry/storage.ts:996-1022`).
- Dry-batch posts `storage`/`cash` plus separate fuel entries, merges overflow, then stamps grade and heat damage.
- Sale outlets price from lot grade/quantity: `effectiveGradeForLot` (`drying.ts:803`) is called in `engine/markets.ts:742,853`, `registry/markets-tool-sell-spot.ts:501`, `registry/logistics.ts:1591`, `registry/market-channels.ts:120`; `grade-discounts.ts#GRADE_DISCOUNTS` supplies multipliers including `heat_damaged: 0.3`.

**Runtime probe.** No full sale invocation (`bun` unavailable); discount table read from source, moisture helpers probed in stages 2–5. **[source-verified]**

**What works / gaps.** End-to-end settlement with a single grade authority. `spoilageAvoidedBu` is informational — the avoided spoilage is realized through lower moisture clearing the wet clock, which is correct. No agentic blocker.

**Fix.** None required.
