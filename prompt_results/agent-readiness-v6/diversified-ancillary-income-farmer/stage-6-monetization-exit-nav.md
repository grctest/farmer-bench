# Stage 6 - Monetization, exit and NAV

Verdict: **Fully functional**.

Goal: reconcile every revenue path, `retire_enterprise`, structures, decommission/disposal proceeds, obligations and both NAV bases; land-enterprise payments counted once.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Retirement | `retire_enterprise` (`src/farmbench/tools/registry/diversification.ts:644`) -> `retireDiversifiedEnterprise` (`src/farmbench/engine/diversified-enterprises.ts:1350`): discharges each asset's decommission liability against accounts payable with disposal proceeds and a cash gate before clearing `energySites` (F18-01 resolved) | source-verified |
| Disposal | `diversifiedDisposalProceedsCents` (`:424`) prices the condition-adjusted resale once | source-verified |
| Liability | `diversifiedDecommissionLiabilityCents` (`:401`) read once by NAV in obligations | source-verified |
| Invariants | `assertDiversifiedState` (`src/farmbench/engine/state/invariants-extra.ts`) bounds meter/energy records |
| NAV | `scoreFarmRun`/`computeDetailedNav` with structure, inventory, obligations buckets; `environmentalQualityBreakdown` signed optional buckets | source-verified |
| Land enterprise | `landEnterpriseNavBucket` counted at par in both bases because already settled in cash - no double count with cash | source-verified |
| Repeat retirement | cleared sites make a second retirement a no-op/`NOT_FOUND`; no residual payable | source-verified |

## Gate results

All applicable gates pass: one book, one NAV read, one discharge per asset.

No findings at this stage.
