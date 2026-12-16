# Stage 6 - Expiry

- Status: **works**, with a Medium gap.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/ecosystem-markets.ts#ecosystemRecordExpired` (680), `#expireEcosystemRecords` (695), `#expireEcosystemRecordsForState` (723), caller `src/farmbench/engine/compliance.ts:321`.

## What works

- On the Night sweep, enrolled/pending and verified records past `endsYearIndex`/`endsDay` are marked `expired`; verified ones that were never settled are paid from the recorded quote and marked settled, with an `ECOSYSTEM_CREDITS_SETTLED` notice; the rest get `ECOSYSTEM_RECORD_EXPIRED`.
- Economic effect is real: the NAV bucket stops counting expired records (`ecosystemNavCents` returns 0 unless verified and unsettled), and the auto-settlement moves cash.

## What is broken

Expiry never applies the permanence clawback: a record that expires before `permanenceYears` are held is settled in full, while cancelling the same record through the programs tool would claw back twice the payment. The expiry path also keeps expired rows forever (status only), so the record collection grows within its cap.

## Fix

Route expiry through `ecosystemPermanenceClawback` (settle net of any clawback, or refuse auto-payment and leave it for the cancel path), and prune terminal records after their clawback window.
