# Stage 6 — Sale and grade (honey-humidity-storage)

**Intent.** Graded lots must settle to cash through buyer channels, with storage quality changing realized price (`lat.md/enterprise-economics.md#Apiary quality#Chains and sale paths`).

**Source-verified chain.** Harvest computes `lotGrade` as the worst of per-colony `honeyGrade` and `apiaryStorageQuality` grades (`registry-apiary-harvest.ts:216-253`) and `valueCents = baseValueCents * lotGradeMultiplier`, booked to `inventory/livestock_sales` (`:317-331`). `manage_bees action:storage` revalues existing honey lots by the grade-price ratio (`registry-livestock-bees-storage.ts:66-78`). Sale paths apply `gradeMultiplier` (`market-sale-paths.ts:316`) with declared grades capped at state grade (`registry-livestock-sales.ts:204-207, 528`) and `buyerChannelGate` (`:877`) enforcing suspension/channel cap. `BUYER_BAND_PREMIUM_PCT` (`apiary-quality.ts:423`) is the single premium table for gate and sale, so a grade downgrade always cuts payable cash.

**Finding (Low).** `get_apiary_quality` (`foundation.ts#apiaryQuality:563`) omits `storedGrade`/`storageLossPct`, so an agent cannot confirm the price-driving storage grade from that tool; the `ApiaryObservation` slice (`observe.ts:948`) has it. **Fix:** include the fields.

**Verdict:** grade→price settlement is live and protected against caller-supplied grade arguments.
