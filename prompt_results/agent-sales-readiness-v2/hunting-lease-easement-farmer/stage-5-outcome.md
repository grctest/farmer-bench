# Stage 5 - Outcome

Does a fixed-seed year show real cash and NAV with no double-pay and forged per-acre rates
ignored?

- Probe command (intended): `bun run farmbench smoke --seed 1` plus the enroll/terminate
  loop from stage 4, diffing cash, NAV and the land-enterprise NAV line.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only). Ledger legs below are read from
  the posting code.

## Source symbols inspected

- `src/farmbench/engine/land-enterprises.ts:229-246` (payment), :360-400 (termination
  clawback), :522-575 (duty clawback), `#landEnterpriseNavBucket` :736-745.
- `src/farmbench/engine/scoring.ts:856, :979, :1029` - `landEnterpriseReceivable` NAV
  line.
- `src/farmbench/tools/registry/land-enterprises.ts:44-50` - acres is the only
  caller-supplied amount.

## Verdict: mint defect

Works:

- Cash moves through real balanced ledger entries on enrollment and clawback, and the
  named accounts (`gov_payments`, `other_income`) carry the revenue side.
- Per-acre rates are engine constants; the caller supplies only `acres`, bounded by the
  field size, so a forged rate is not accepted.
- The duty breach posts its clawback once and marks the duty breached, so a Night replay
  cannot double-charge the same duty.

Broken:

- **Repeat payment (F67-01).** Enroll/terminate cycles keep 80% of the prorated annual
  payment each time, so a year can mint many times the published band.
- **NAV double count (F67-02).** `landEnterpriseNavBucket` counts each active
  enrollment's `annualPaymentCents` as a NAV asset (`scoring.ts:856`), but that payment
  was already received in cash at enrollment and there is no future receivable (the
  enrollment expires in the same year). The same cents are counted twice, and the phantom
  asset stays on the books even after the cash is spent.

Fix: one payment per field-year, and either drop the NAV line or recognize an actual
receivable (e.g. unpaid contract balance) instead of the settled annual payment.

Findings: F67-01, F67-02.
