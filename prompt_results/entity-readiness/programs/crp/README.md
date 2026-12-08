# CRP conservation reserve program (`crp`) readiness audit

Entity: `crp` - a conservation enrolment on eligible parcels with a multi-year land commitment and an annual rental payment.

## Evidence setup
- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- **No runtime probe was performed.** Claims are `source-verified`, `committed-artifact`, `historical` or marked not re-probed.
- Sources read: `engine/programs.ts`, `engine/finance/transfers-night.ts`, `engine/finance-system.ts`, `engine/agronomy.ts`, `engine/lease-engine.ts`, `engine/calibrated-finance.ts`, `tools/registry/leases.ts`, `tools/registry/programs.ts`, `tools/registry/observe.ts`, `engine/observe-alerts.ts`, `engine/state/invariants.ts`.

## Overall verdict
Partially functional -> **Partially functional** (unchanged after re-verification).

- **Technical support:** Enrollment (`enroll_crp`), Night rental settlement (`crpRentalNight`), breach penalty/unenrolment, annual cap and manual unenrolment are all live and state-backed. The main gaps: no contract term is ever recorded per enrolment, no signup window is enforced at enrolment, and owned-parcel CRP cover is not blocked from planting (only leased parcels with a conservation restriction are).
- **Economic result:** rental is paid from the calibrated band under a 5,000,000c annual cap (`calibrated-finance.ts:359-368`), so revenue is bounded and plausible; actual profitability is **not re-probed**.

## Files
- `stage-01-identity-eligibility.md` - stages 1-2
- `stage-02-enrollment-deadlines.md` - stage 3
- `stage-03-payment-night.md` - stages 4-6
- `stage-04-live-path-observation-repeatability.md` - stages 7-8
- `findings-and-fixes.md`
- `verification.md`

## Enhancement pass

Re-derived from current source (no runtime probe). Original 7 findings: 7 confirmed, 0 corrected, 0 invalidated. New: 2 (NEW-01 `programsState` invariant gap, NEW-02 CRP readout gaps).

Enhanced counts: Critical 0 - High 1 - Medium 3 - Low 5 (9 findings).
