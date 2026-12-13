# Verification - conservation easement

## Fixed evidence setup

- Seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**.
- Runtime **not re-probed**: no dispatcher probe, no test suite, no check chain, no live model provider (no operator authorization in this batch).

## Verified (source-verified)

- `LAND_ENTERPRISES.conservation_easement` exists at 6,500c/acre with duty day 120 and payment day 30 (`src/farmbench/engine/land-enterprises.ts:63-72`).
- The enrollment record has a monotonic unique id and the same-field same-year guard (`land-enterprises.ts:15-28`, `193-211`).
- Payment is prorated and posted at enrollment with a per-enrollment once key (`:204-246`).
- `croppingAcresForLandEnterprise` and `enterpriseUse` are consumed by planting, agronomy, zone fan-out, contractor hire, perennial blocks and animal enterprises (`src/farmbench/tools/registry-work-order-planting.ts:624-631`; `src/farmbench/engine/agronomy.ts:1212`, `1217-1223`, `1303`, `2048`, `2061`; `src/farmbench/engine/zone-fanout.ts:45-67`; `src/farmbench/tools/registry/machinery/hire-contractor.ts:286-294`; `src/farmbench/engine/perennial-blocks.ts:428`; `src/farmbench/engine/animal-enterprises.ts:321`).
- Early exit claws back 20%, posts once, floors cash at zero and carries the remainder to payables (`land-enterprises.ts:348-431`).
- A duty breach posts a clawback on Night and marks the duty (`:504-607`; `src/farmbench/engine/events.ts:1237`).
- Termination deletes the record and flags with no history marker, so re-enrollment is accepted (`:348-431`, `174-299`).
- NAV adds `annualPaymentCents` for active enrollments on top of the cash receipt (`:729-745`; `src/farmbench/engine/scoring.ts:856`, `979`, `1029`).
- Enrollment does not inspect an existing crop stand (`:184-203`).

## Not verified

- Runtime behaviour of enrollment, payment, clawback or NAV.
- Whether the NAV bucket was intended to be a deferred receivable.
- Economic easement-versus-crop margin.

## Queries used

- `grep` over `src/farmbench` for: `enroll_land_enterprise`, `terminate_land_enterprise`, `get_land_enterprise_status`, `advanceLandEnterpriseNight`, `landEnterprise`, `croppingAcresForLandEnterprise`, `croppingAcresZoneIds`, `cropFullyCommittedForField`, `enterpriseUse`, `paymentDueDay`.
- Direct reads of `land-enterprises.ts`, `tools/registry/land-enterprises.ts`, `scoring.ts`, `events.ts`, `agronomy.ts`, `zone-fanout.ts`.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | CE-01..CE-04 and the provenance half of CE-05 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

CE-05's economic claim is **needs-runtime**. No prior audit finding was relied on for status; the prompt note "no receipt/NAV double count" is contradicted by the current source (CE-02).
