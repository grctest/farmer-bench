# Stage 6 — NAV

**Verdict: works.** Verified, unsettled credits enter NAV at a published weight; settled credits leave the book bucket. **[source-verified]**

**Design intent.** `lat.md/validity.md` expects settled value on the balance sheet; the prompt asks whether credits enter NAV or remain off it.

**Current source trace.**
- `ecosystem-markets.ts#ecosystemCreditsNavCents:391-409` sums `ecosystemNavCents(record, program)` over records with `status:'verified'` and `(record.note ?? '') !== 'credits settled'`.
- `#ecosystemNavCents:574-584` = payment for `creditsIssued` minus any clawback, so a reversal immediately reduces the NAV contribution.
- `scoring.ts` imports and uses it at :154, :677, :722, :795, :823 (weights) and :1041 (book-quality total); `tools/registry/observability.ts` exposes the NAV bucket. **[source-verified]**

**Runtime probe.** Not run for full NAV; helper formulas and scoring call sites source-verified.

**What works / gaps.** Credits are genuinely scored. Gap: a free-text `note:'credits settled'` is the only marker separating book value from settled cash; a settlement path that omits the note would double-count value. **[source-verified]**

**Fix (Low).** Add typed `settledYearIndex`/`settledDay` to `EcosystemMarketRecordState` and filter on it instead of the note.
