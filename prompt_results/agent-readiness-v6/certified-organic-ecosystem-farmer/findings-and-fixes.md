# Findings and fixes — certified-organic + ecosystem-services farmer

Severity-ranked, fully re-derived from current source on 2026-11-28. Regression scenarios are **proposed, not executed**. All material claims are **source-verified** unless labelled otherwise.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F09-01 | Medium | 2,7 | Catalog `organic` declares `transition_years:3` and `premium_pct:18`; `certificationUnreachableThisRun` returns `3*365 > 365 - day`, true for every day of year 0, so the 18% premium cannot be earned in a 365-day run. Reachable in-season profiles are `organic_transitional` (0y/9%) and `pollinator_friendly` (0y/6%, changed in `d65e9624`); `local_csa` is channel-gated. | `src/farmbench/engine/certifications.ts#certificationUnreachable:176`, `#certificationDaysRemaining:133`; `src/farmbench/catalog/data/certifications/certifications.json` | Add a one-season organic profile with an explicit reduced premium (or a designated entry tier) while keeping `unreachableThisRun` disclosure for the multi-year tier. | Apply a reachable organic profile and assert a non-zero premium on a covered certified sale inside 365 days. | Apply multi-year `organic` and assert `unreachableThisRun:true`, zero premium, no crash. |

## Now-fixed / resolved since prior audit

| Prior item | Current status | Evidence |
|---|---|---|
| `auditCertificationsNight` unwired | **Fixed** | Called by `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight:105` (source-verified). |
| `withAutoRecordedWorkOrders` / machine-filed entries unwired | **Fixed** | `recordCompletedWorkOrder` called by `src/farmbench/engine/scheduler/index.ts:2077` (source-verified). |
| `executeCommand` dead auto-log path | **Resolved as intentional** | `src/farmbench/engine/commands.ts#executeCommand:69` carries `@intentional-unwired` (line 1) and `lat.md/agent-readiness.md:99` documents it; not an advertised agent loop. |
| Design docs claiming the hooks are dead | **Fixed** | `lat.md/agent-readiness.md:99` now names both live callers (committed-artifact). |
| `pollinator_friendly` 2-year transition | **Recently changed** | Catalog now `transition_years:0`, premium 6% (commit `d65e9624`, source-verified). |

## Checked non-findings

- `resolveCertificationSale` is called by every crop sale outlet; caller prices cannot override the catalog premium.
- `verifyEcosystemCreditsFromState` and `ecosystemCreditPaymentCents` are live; the shape-only helper risk is tracked under F101-03 (narrower credit-stacking lens), not as a certified-sale defect.
- `file_acreage_report`/`postFsaArcPlc` day-137 check is state-derived, not caller-forged.
- Records are deduplicated and inspector-visible; machine and agent entries are not double-counted.
