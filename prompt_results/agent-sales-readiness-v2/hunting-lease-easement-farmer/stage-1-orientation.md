# Stage 1 - Orientation

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES` (59), `#publishedLandEnterpriseBands` (711), `#landEnterpriseAlerts` (604), `src/farmbench/tools/registry/land-enterprises.ts#get_land_enterprise_status` (126).

## What works

The status read publishes both offerings with their annual payment bands and restrictions, the active enrollments with committed acres and expiry year, and the duty rows (day-120 stewardship for the easement, day-90 safety for the hunting lease) with due day, acknowledged/breached state and `enablingTool: 'honour_land_enterprise_duty'`. Caller per-acre rates are not part of the API - the payment comes from the profile.

## What is broken

The status does not disclose the early-exit clawback preview beside each enrollment (the helper exists at `:643-702`), so the cost of terminating is not visible before the decision.

## Fix

Add `clawbackPreviewCents` and `unearnedPaymentCents` to each enrollment row.
