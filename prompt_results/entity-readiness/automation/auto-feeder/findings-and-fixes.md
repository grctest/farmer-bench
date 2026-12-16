# Findings and fixes - auto feeder (auto_feeder)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| AF-SERVICE-REBILL | Medium | Historical, not re-verified | Wear-cycle service can be re-billed |
| AF-LABOUR-CREDIT | Medium | Historical, not re-verified | Labour credit applies to unbound or worn assets |

## AF-SERVICE-REBILL - Wear-cycle service can be re-billed

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** Servicing inside the wear cycle can charge the service cost again without a new wear interval, so the annual service line can exceed the published 180,000c once.

**Evidence.** Prompt note records AF-M2 as open; service is `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` and wear `#useAutomationAsset`. Not re-probed.

**Fix.** `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset`

**Regression scenarios.**

- Positive: Two services in one wear interval charge once and the second returns an ALREADY_SERVICED code.
- Negative: A worn asset serviced after a full cycle is charged normally.

## AF-LABOUR-CREDIT - Labour credit applies to unbound or worn assets

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The published labour saving can be credited while the asset is unbound or worn out and therefore not executing, so saved hours appear without work.

**Evidence.** Prompt note records AF-M1; the saving flows through `src/farmbench/engine/automation-assets.ts#automationLabourHoursForState`. Not re-probed.

**Fix.** `src/farmbench/engine/automation-assets.ts#automationLabourHoursForState`

**Regression scenarios.**

- Positive: Only executing assets reduce labour, and an unbound feeder's saved hours are zero.
- Negative: A serviced, bound feeder still earns its full published saving.

Back to the [pack index](README.md).
