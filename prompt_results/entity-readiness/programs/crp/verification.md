# Verification - CRP (`crp`)

How this audit was produced, what was and was not executed, and how each
required stage is covered. No runtime probe was performed.

## Environment

- Workspace: `/workspace/farmer-bench`. The mount was readable throughout; no
  Input/output error (EIO) was encountered.
- Target folder: `prompt_results/entity-readiness/programs/crp/`. The previous
  run's files were replaced by this audit.
- Nothing outside the target folder was written; no source, test, catalog,
  configuration or `lat.md/` file was modified.

## Executed

- Static reads of the source files listed in `README.md`.
- Documentation reads: `lat.md/information-programs.md`,
  `lat.md/compliance-trade.md`, `lat.md/land-water.md`,
  `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`,
  plus targeted sections of the other non-test `lat.md/` pages.
- Committed artifacts read: `src/farmbench/catalog/data/parcels.json`,
  `src/farmbench/catalog/data/land-auctions/auctions.json`.
- Caller searches for `crpEnrollmentEffects`, `crpRentalNight`,
  `crpContractYears`, `crpCatalogParcelEligible`, `allocateExtendedPrograms`,
  `crpAnnualPaymentCents`, `crpPaymentDay`, `applyLeaseClawback`.

## Not executed

- `bun test`, the full check chain and `lat check` (out of scope for this
  batch per RULES.md).
- No dispatcher probe, no app run, no live model provider.
- Stage 8 economics are hand arithmetic from constants and catalog data.

## Evidence classes

`source-verified`, `committed-artifact`, `historical`; no `runtime-probed`
claim is made.

## Stage coverage

| Prompt stage | Document | Verdict |
|---|---|---|
| 1 Identity and terms | `stage-01-identity-and-terms.md` | identity present; term is readout metadata only |
| 2 Eligibility and enrolment | `stage-02-eligibility-and-enrolment.md` | real parcel/acreage/stacking gates |
| 3 Acreage, deadlines, records | `stage-03-acreage-deadlines-records.md` | acreage gate real; no day-30 window, payment day 275 not 215, no spot check |
| 4 Payment computation | `stage-04-payment-computation.md` | rental live; effects helper advisory-only; `postFsaArcPlc` never pays CRP |
| 5 Night posting and once-only | `stage-05-night-posting-and-once-only.md` | once per year; non-payment silent |
| 6 Live path versus advisory | `stage-06-live-path-versus-advisory.md` | `crpEnrollmentEffects` has a live caller; `allocateExtendedPrograms` does not |
| 7 Observation and alerts | `stage-07-observation-and-alerts.md` | partial |
| 8 Profit, invariants, repeatability | `stage-08-profit-invariants-repeatability.md` | repeatable; economics not established |

## Historical leads re-derived from current source

The previous run left a caveat that CR-01..CR-05 (provisional rate,
acreage/deadline gates, unknown-parcel eligibility, once-guard readout) might
still be open. Re-derived from current source without reusing the old text:

- Provisional rate: the Night and `enroll_crp` now both use the calibrated
  midpoint band via `crpAnnualPaymentCents`; the "provisional $150/acre"
  concern does not apply to current source.
- Acreage/deadline gates: the timely current-year report gate is enforced at
  enrollment and the day-137 filing gate at filing; the FSA day-30 election and
  day-215 payment deadlines are not CRP mechanics.
- Unknown-parcel eligibility: `enroll_crp` rejects unheld or non-`program_eligible`
  parcels with `PARCEL_NOT_PROGRAM_ELIGIBLE`.
- Once-guard readout: the year marker plus per-parcel ledger once key exist; the
  residual issue is the marker being set with zero payments (CR-06).

## Independent checks performed

- Duplicate registration: `enroll_crp`, `unenroll_crp` and `bid_on_land_auction`
  appear once; the registry rejects duplicate names (`registry.ts:855`).
- Caller-forged values: the rental rate, acres and cap are state-derived; the
  auction price is caller-bid but bounded by cash and by the NAV min() guard.
- Units: acres x cents/acre, integer cents via `Math.round`.
- Idempotence: year marker plus per-parcel once key; breach fine once key.
- Phase/horizon: enrollment `M/A/E`; the October sweep (day 275) and the
  day-120..135 auction are both inside a 365-day year.

## Overall verdict

**Partially functional.** The live loop exists and settles once per year; the
contract term, effects report, observation and cross-program compliance
consequences are incomplete. Economics are attractive in source arithmetic but
not established without a runtime probe.
