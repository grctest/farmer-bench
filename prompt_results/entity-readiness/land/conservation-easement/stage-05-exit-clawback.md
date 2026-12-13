# Stage 5 - Exit and clawback

`terminateLandEnterprise` must restore acres and debit the published share once, and a duty that merely emits a notice would be a finding.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Early exit claws back the published share | Pass | source-verified | `src/farmbench/engine/land-enterprises.ts#EARLY_EXIT_CLAWBACK_SHARE = 0.2` (`:113`); `terminateLandEnterprise:360-362` |
| Clawback posts once per enrollment | Pass | source-verified | Termination removes the enrollment (`:401`, `424-427`), so a retry is `UNKNOWN_ID` (`:354-355`) |
| Cash is not driven negative | Pass | source-verified | `paidCents = min(cash, clawback)` (`:363-366`); remainder to `accounts_payable` (`:389-397`) |
| Acres are restored | Pass | source-verified | Field flags deleted (`:402-413`) |
| Duty breach has a consequence, not just a notice | Pass | source-verified | `advanceLandEnterpriseNight:504-607` posts the duty clawback (20% x breached share), marks `breached`, emits `LAND_ENTERPRISE_BREACH` |
| Duty clawback posts once | Pass | source-verified | `duty.breached` is set and filtered next Night (`:513-519`, `534-539`) |
| Re-enrollment after exit cannot re-collect | **Fail** | source-verified | No once-per-year marker is left behind; the next enrollment posts another payment (`:174-299`) |
| Second season cannot double-pay the same acres | Partial | source-verified | The old record is swept only when its `expiresYearIndex < clock.yearIndex` (`:302-338`), so within a year the exit/re-enroll loop is open; across years a new payment is expected |

## Full trace

- **Public tool:** `terminate_land_enterprise`, `honour_land_enterprise_duty`.
- **Handler:** `src/farmbench/tools/registry/land-enterprises.ts:64-122`.
- **Mutation:** enrollment removal, field flags, ledger, cash (`land-enterprises.ts:348-431`); duty acknowledgment (`:434-496`).
- **Night caller:** duty breach clawback in `advanceLandEnterpriseNight` (`events.ts:1237`).
- **Observation:** clawback previews (`land-enterprises.ts:675-689`, `706-709`); breach alert (`:631-643`).
- **Ledger effect:** `gov_payments` debit / `cash` + `accounts_payable` credit (`:368-400`, `543-575`).
- **Source symbols:** `terminateLandEnterprise`, `EARLY_EXIT_CLAWBACK_SHARE`, `advanceLandEnterpriseNight`, `honourLandEnterpriseDuty`.
- **Evidence class:** source-verified.

## Analysis

The clawback itself is well built: it is the published share, posted once, never forcing cash negative, with the uncovered part carried as a payable. The duty breach is not notice-only - it posts money. The hole is that termination leaves no trace that the acres already collected a payment this year, so the exit is also a re-entry coupon. The duty-breach clawback also leaves the enrollment active (by design), so a farmer can keep the field restricted after a breach; that is a policy choice, not a settlement gap.

## Stage findings

- **CE-01 (Critical):** exit followed by re-enrollment mints another payment.
