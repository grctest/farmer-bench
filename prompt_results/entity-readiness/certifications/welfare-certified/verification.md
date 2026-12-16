# Verification - welfare certified

## Checked

- Source-first document read.
- Current source: `certifications.json` welfare row, `certifications.ts` status/reachability/crop/premium/records/sale helpers plus audit and suspension, `observe-views.ts#salesView`, `reputation.ts#regulatorStandingView`, `recordWelfareReputation` caller in the processing sale path.

## Not checked

- No test/provider/dispatcher probe. Welfare enrolment gate, premium cents and standing magnitude are unproven at runtime.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
