# Stage 6 — NAV

**Verdict: Works.** Verified, unsettled credits enter NAV at a published weight; settled credits leave the book bucket.

**Design intent.** `lat.md/validity.md` expects settled value on the balance sheet; the prompt asks whether credits enter NAV or remain off it.

**Source-verified trace (S).**
- `engine/ecosystem-markets.ts#ecosystemCreditsNavCents` (`:391-409`) sums `ecosystemNavCents(record, program)` over records with `status:'verified'` and `note !== 'credits settled'` (off-balance-sheet book value).
- `#ecosystemNavCents` (`:574-584`) = `ecosystemCreditPaymentCents(program, record.creditsIssued ?? 0) − (clawback if any)`, so a reversal immediately reduces the NAV contribution.
- `engine/scoring.ts` imports and uses it at `:154` (catalog value), `:677`, `:722` (breakdown), `:795`, `:823` (weights 0.5–1) and `:1041` (total book-quality adjustment). `tools/registry/observability.ts:1228` exposes `nav.ecosystemCredits ?? nav.ecosystemCreditsNavCents ?? 0`.

**Runtime probe (R).** Not run for full NAV; helper formulas and scoring call sites source-verified.

**What works / gaps.** Credits are genuinely scored, not off-book-only. Gap: the `note:'credits settled'` string is the only marker separating book value from settled cash; if a record is settled through a path that forgets the note, the same value could be double-counted in NAV.

**Fix.** Add a typed `settledYearIndex/settledDay` field to `EcosystemMarketRecordState` and filter on it in `#ecosystemCreditsNavCents` instead of a free-text note (Low: `engine/state/advanced-systems-state.ts`, `ecosystem-markets.ts:391-409`).
