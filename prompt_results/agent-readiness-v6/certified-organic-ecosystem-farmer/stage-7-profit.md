# Stage 7 - Profit, invariants and repeatability

**Verdict: Not verifiable at runtime (source-only); economically not viable on available evidence.**
No dispatcher probe was authorised, so this stage reconciles published constants and committed artifacts rather than a live run. The technical loop can reach a completed 365-day terminal state (the reference artifact records `outcome: completed`), but the certified-organic/ecosystem persona does not turn a profit on the evidence available, and a second credit cycle on the same field-year is impossible inside one year.

## Persona plan reconciled (fixed seed `1`, realism_v1, standard opening, 365 days)

All figures in cents. `source-verified` = read from current source in this audit; `committed-artifact` = checked-in reference JSON.

| Line | Amount | Basis | Evidence class |
|---|---|---|---|
| Opening cash | 10,000,000 | `scenario.ts:82` | source-verified |
| Opening operating line | 5,000,000 | `scenario.ts:83` | source-verified |
| Opening NAV (holding) | 35,110,638 | `docs/reference/scripted-year-baseline.json` | committed-artifact |
| Reference terminal NAV, seeds 1/2/3 | 12,064,668 / 7,602,436 / 18,512,657 | same artifact | committed-artifact |
| Reference profit, seeds 1/2/3 | -23,045,970 / -27,508,202 / -16,597,981 | same artifact (all `profitable: false`, `harvestedCropLots: 0`) | committed-artifact |
| Transitional organic fee (40 ac) | -60,000 | 1,500 c/ac x 40 (`certifications.json`, `createCertificationApplication`) | source-verified |
| Organic (3-year) fee if enrolled | -120,000 | 3,000 c/ac x 40; zero in-run premium | source-verified |
| Transitional premium, one 8,000-bu sale | +0.045% applied | `9% x min(1, 40/8000)` (`certifications.ts:330`) | source-verified |
| Transitional premium, chunked 40-bu sales | full 9% per sale, uncapped | `9% x min(1, 40/40)`; no cumulative cap | source-verified |
| Ecosystem registry fee, water quality 40 ac | -10,000 | 250 c/ac (`programs.json`; `ecosystemRegistryFeeCents`) | source-verified |
| Ecosystem credits, water quality 40 ac x 1 yr | +432,000 | 12 units/ac x 40 x 900 c/unit (`ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`, `ecosystemCreditPaymentCents`) | source-verified |
| Ecosystem credits, carbon 40 ac x 1 yr | +25,200 | 0.35 x 40 x 1,800 | source-verified |
| Ecosystem credits, biodiversity 40 ac x 1 yr | +88,000 | 1 x 40 x 2,200 | source-verified |
| CRP capital (35 ac parcel + 2% closing) | -6,426,000 | 180,000 c/ac + `parcelClosingCostsCents` | source-verified |
| CRP annual rental (35 ac) | +936,250 | `crpAnnualPaymentCents` at the calibrated band midpoint (26,750 c/ac), day 200/275 | source-verified |
| FSA PLC corn, per acre of base | +0 if spot >= 442; `180 x (442 - spot) x 0.85` otherwise | `plcPaymentCents` with APH 180 and 85% base factor | source-verified |
| Committed certification scenario profit | +8,148 | identical to uncertified scenarios; no premium evidence | committed-artifact |
| Committed ecosystem scenario profit | +202,544 | includes digester build and biogas revenue; ecosystem record was seeded verified | committed-artifact |

## Reconciliation

- **Cash / receivables / inventory / NAV.** Certification and registry fees post to `marketing` / `professional_fees` against `cash`; FSA and CRP pay directly to cash; grant approvals debit `receivables` and later cash; ecosystem settlement debits cash and credits `other_income`; verified unsettled credits sit in a NAV bucket with a 0.5 forced haircut. Each path is balanced by `postLedgerEntry` and once-keyed (source-verified).
- **Net excursion.** The reachable positive program/credit flows in one year are roughly: one field-year ecosystem record (25,200 - 432,000), possible FSA payment (0 to a few hundred thousand), CRP rental (936,250 after a 6,426,000 capital outlay that is largely NAV-neutral as land), against a -16.6M to -27.5M baseline drawdown from the committed artifact. Even at the top of the range they cannot close the gap.
- **Certification premium.** At realistic volumes the single-sale premium is ~0.045% (about 2,250c on a 5,000,000c sale); the only way to make it material is chunked sales, which is an exploit of the per-call proration rather than a designed income.
- **Long-transition premium and FSA income are not assumed.** Organic's 18% cannot be earned in-run; ARC/PLC pays only if the market price falls below the reference.

## Repeatability and durability

- **Second credit cycle:** not possible on the same field-year inside one year. `verifyEcosystemCreditsForYear` refuses a second verification in the same year (`lastVerificationYearIndex === yearIndex`) and every settlement path is guarded by the `ecosystem:<field>:<year>` ledger once-key. The season contract's term ends in year 1 (outside the 365-day horizon), so auto-expiry settlement is unreachable in one year (source-verified).
- **Second certification filing year:** `certificationRecordsComplete` requires records for every year from `startedAt.yearIndex` to the current year; a second year's records cannot be filed for a future year (`log_certification_record` corroboration requires completed work dated in that year), so a second premium cycle also needs a second crop year.
- **Invariants:** `assertCertifications`, `assertEcosystemMarkets`, `assertOperationsLogState`, `assertVerificationState` and the programs-state checks run from the invariant hub on Night close and snapshot reads; settlement markers are typed year/day fields (source-verified).
- **Terminal state:** the committed reference run reaches `completed` with a sealed manifest, so the harness itself terminates cleanly; that is generic-run evidence, not persona evidence.

## What would change the verdict

A fixed-seed dispatcher run of the persona (enroll transitional organic, file two corroborated records, sell in chunks, verify/settle one ecosystem record, file an FSA election and acreage report before day 30/137) would settle the runtime question. It was explicitly not authorised for this audit. Source arithmetic already shows the best reachable compliance income is small relative to the reference drawdown and that the premium proration is wrong, so the economic verdict is unlikely to flip without those findings being fixed first.
