# Findings and fixes - 56 ecosystem-credit-sale farmer

Ranked Critical / High / Medium / Low. No Critical findings.

## Medium

### F56-1 - Two automatic settlement paths use different valuation authorities

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** path A settles from `settlementQuoteCents` (`engine/ecosystem-markets.ts:690-707`); path B recomputes `ecosystemCreditPaymentCents` from the programme (`engine/financial-lifecycle.ts:253-278`). Both are Night-driven (`compliance.ts:321`; `financial-lifecycle.ts:242-325`).
- **Why it matters:** the same record can be worth different amounts depending on which sweep reaches it first. Dedupe by note prevents double payment but not inconsistent payment.
- **Exact fix:** make one authority (persisted quote) used by all settlement paths, or delete path B's settlement leg and let it only expire.
- **Positive regression:** run both sweeps in either order on one record and assert the posted amount equals the recorded quote once.
- **Negative regression:** a settled record is never paid again by the other sweep.

### F56-2 - Sales observation hides payment terms and evidence

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** `engine/observe-views.ts:1287-1288` sets `settlementQuoteCents: 0` and `evidenceLogged: 0` for every record, although the record carries real `settlementQuoteCents` and evidence.
- **Why it matters:** the agent cannot compare the credit quote or see whether evidence is logged before deciding to sell, verify or wait.
- **Exact fix:** publish `record.settlementQuoteCents ?? 0` and a real evidence count (e.g. logged operations linked to the field).
- **Positive regression:** a verified record shows its actual quote in the slice.
- **Negative regression:** an unverified record shows 0 quote and is not marketed as sellable.

## Low

### F56-3 - Prompt premise "no scored NAV bucket" is stale

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `ecosystemCreditsNavCents` is folded into scoring with a 0.5 haircut bucket (`engine/scoring.ts:151-172, 814-815, 843, 1135`).
- **Why it matters:** an audit premised on invisibility would wrongly report a dead end.
- **Exact fix:** update the prompt/design assumption; no source change.
- **Positive regression:** a verified unsettled credit changes NAV.
- **Negative regression:** a settled credit does not.

### F56-4 - `verifyEcosystemCredits` is not the live tool path

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** the live tool calls `verifyEcosystemCreditsFromState` (`tools/registry/advanced-systems.ts:1751`); the bare `verifyEcosystemCredits` is called only by the scripted runner (`runner/scripted.ts:1075`) and internally by `verifyEcosystemCreditsForYear` (`engine/ecosystem-markets.ts:469`).
- **Why it matters:** the prompt names a helper that is not the dispatcher entry point; a naive trace could miss the real authority chain.
- **Exact fix:** document the chain FromState -> ForYear -> verify in `lat.md`.
- **Positive regression:** n/a (documentation only).
- **Negative regression:** n/a.

### F56-5 - Manual settlement stamps only the note, not the settled year/day

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** manual settle sets `note: 'credits settled'` (`tools/registry/advanced-systems.ts:1845`) while auto path A also sets `settledYearIndex`/`settledDay` (`engine/ecosystem-markets.ts:722-727`).
- **Why it matters:** dedupe relies on a string note for the manual path; two records with the same note convention but different settlement provenance are harder to audit.
- **Exact fix:** set the settled year/day stamps in the manual tool too.
- **Positive regression:** manual settle writes both stamps.
- **Negative regression:** a retry still returns `ALREADY_SETTLED`.
