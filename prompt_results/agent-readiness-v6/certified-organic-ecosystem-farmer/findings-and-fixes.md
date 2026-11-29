# Findings and fixes — certified-organic + ecosystem-services farmer

Re-derived from current source at HEAD `b170effb` (2026-11-28). The sole open finding still reproduces; all four prior resolved items were re-verified and remain fixed. Regression scenarios are **proposed, not executed**. All claims **source-verified** unless labelled otherwise.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F09-01 | Medium | 2,7 | Catalog `organic` declares `transition_years:3`, `premium_pct:18`; `certificationUnreachableThisRun` returns `definition.transition_years * 365 > 365 - clock.day` (`:176`), i.e. `1095 > 365 - day`, true for every day of year 0, so the 18% premium cannot be earned in a 365-day run. Reachable in-season profiles are `organic_transitional` (0y/9%) and `pollinator_friendly` (0y/6%); `local_csa` (0y/12%) is channel-gated. | `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun:176`, `#certificationDaysRemaining:133`; `src/farmbench/catalog/data/certifications/certifications.json` | Add a one-season organic profile with an explicit reduced premium (or a designated entry tier), while keeping `unreachableThisRun` disclosure for the multi-year tier. | Apply a reachable organic profile and assert a non-zero premium on a covered certified sale inside 365 days. | Apply multi-year `organic` and assert `unreachableThisRun:true`, zero premium, no crash. |

## Now-fixed / resolved since prior audit (re-verified current source)

| Prior item | Current status | Evidence |
|---|---|---|
| `auditCertificationsNight` unwired | **Fixed** | called by `finance/lending-night.ts#settlementSweepsNight:132` (source-verified) |
| `withAutoRecordedWorkOrders` / machine-filed entries unwired | **Fixed** | `recordCompletedWorkOrder` called by `engine/scheduler/index.ts:2090` (source-verified) |
| `executeCommand` dead auto-log path | **Resolved as intentional** | `@intentional-unwired` at `commands.ts:1`; documented in `lat.md/agent-readiness.md` (source + committed-artifact) |
| Design docs claiming hooks dead | **Fixed** | `lat.md/agent-readiness.md` names both live callers (committed-artifact) |
| `pollinator_friendly` 2-year transition | **Recently changed** | current catalog `transition_years:0`, `premium_pct:6` (committed-artifact + source) |

## Checked non-findings

- `resolveCertificationSale` is called by every crop sale outlet; caller prices cannot override the catalog premium.
- `verifyEcosystemCreditsFromState` and `ecosystemCreditPaymentCents` are live; evidence-authority defects are tracked under the narrower credit-stacking lens (F101-01/02/03), not as a certified-sale defect here.
- FSA day-137 filing check and CRP Night rental are state-derived and reach live Night callers.
- Records are deduplicated and inspector-visible; machine and agent entries are not double-counted.
