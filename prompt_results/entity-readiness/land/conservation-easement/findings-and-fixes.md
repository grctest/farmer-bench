# Findings and fixes

No Critical, High or Medium finding was established from source. Three Low
findings.

## F-01 (Low) — `paymentDueDay` is published but never read

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/land-enterprises.ts:71,104,139,218`
  (`paymentDueDay`), payment booked at `:229-246`.
- **Why it matters:** the bands and the enrollment advertise a payment day (30)
  that no code honours; the payment posts at enrollment. `paymentAuthority:
  'enrollment'` suggests this is intentional, but the field is dead metadata an
  agent may plan around.
- **Exact fix:** either post the annual payment in the Night sweep on
  `paymentDueDay` (and drop the synchronous posting), or remove `paymentDueDay`
  from the bands/enrollment and document "paid at enrollment".
- **Positive regression:** after enrollment, the payment ledger entry exists
  exactly once and its posted day equals `paymentDueDay` (if honoured).
- **Negative regression:** a second enrollment in the same year posts no second
  payment.

## F-02 (Low) — Duplicate/existing-use guard reads pre-sweep field state

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/land-enterprises.ts:196-204` reads
  `state.fields`; `swept.fields` is computed at `:178`.
- **Why it matters:** if an enrollment expired this year, the sweep (`:301-338`)
  clears `enterpriseUse`/`enrolledAcres` in `swept`, but the guard inspects the
  un-swept `state.fields`, so a same-call re-enroll can spuriously return
  `PRECONDITION_FAILED`.
- **Exact fix:** use `swept.fields` instead of `state.fields` in the guard.
- **Positive regression:** re-enrolling a field whose prior easement expired in
  the same call succeeds.
- **Negative regression:** re-enrolling a field with an active easement still
  returns `PRECONDITION_FAILED`.

## F-03 (Low) – Land NAV is not marked down for the cropping restriction

- **Evidence class:** source-verified (intent unverified)
- **Symbol:** `src/farmbench/engine/scoring.ts:604` `landMarketValueCents(state)`
  versus the excluded `landEnterpriseReceivable` (`:107,698,748`).
- **Why it matters:** encumbered land is valued at full cropland value while the
  compensating payment is excluded from assets. This may be intentional (the
  easement payment is the compensation), but it is not documented as a NAV
  decision.
- **Exact fix:** if intended, document it beside the `landEnterprise` haircut
  note in `scoring.ts`; if not, apply an easement haircut to the affected acres.
- **Positive regression:** NAV with an active easement equals NAV without it
  plus the documented treatment (no silent change).
- **Negative regression:** removing the easement does not increase NAV twice.
