# Stage 04 — Compliance and deadlines — manure lagoon

Gate classification: **Partial (F-01, F-15)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1,000` | `engine/compliance.ts:508` |
| source-verified: one-time 25,000¢ review penalty + `CONSTRUCTION_REVIEW_OVERDUE` notice | `compliance.ts:511`, `:653-699` |
| source-verified: fee quote at ≥1,000 AU | `manure-management.ts#mmpConstructionPermitFeeCents:246-258`, `manure-management.ts:168-171` |
| source-verified: review marker writer | `compliance.ts#recordConstructionReview:544-554`, tool `tools/registry/finance-filings.ts:53` |
| source-verified: live sweep caller | `finance/lending-night.ts:124` |
| source-verified/absent: no lagoon capacity in `animalUnitCapacity` | `manure-management.ts:101-114` |

## Full implementation trace

Public tool/action: `get_mmp_status`, `file_report report_type:mmp`, `file_tax_filing`-style review tool writing `construction_review:<year>:passed`.

Schema/registration: registered once each; rejection codes (`PREREQUISITE`, `ALREADY_FILED`, `INSUFFICIENT_FUNDS`) registered.

Availability: review gate requires effectiveAnimalUnits ≥ 1,000 and 90 days since initial filing; below that no penalty.

Handler → engine mutation: `sweepMmpDeadlines` posts once-per-year MMP late penalties and a one-time 25,000¢ construction-review fine with a regulator standing hit; markers in `programsState.applications` prevent repeats.

Scheduler/Night: `covenantsNight` in `finance/lending-night.ts:118-124`.

Observation/alert: `get_mmp_status` reports `constructionPermitReviewRequired` and fee quote; notices are dated/non-destructive but have no enabling tool.

Ledger/NAV/settlement: balanced `fines`/`cash` postings.

Invariants: plan shape checked by `state/manure-invariants.ts#assertManureManagementPlanState`.

Evidence class: source-verified; no runtime probe.

## Conclusion

The 1,000 AU deadline machinery is genuinely live with a dated penalty, but it is driven by catalog CFO facilities/herd head count. Registering even a very large lagoon does not change it, so the lagoon-specific compliance claim in the prompt is not implemented.
