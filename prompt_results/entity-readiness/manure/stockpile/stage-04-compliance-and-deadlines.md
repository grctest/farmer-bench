# Stage 4 - Compliance and deadlines

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the setback and winter rules apply when a stockpile is field-spread, and does a missed deadline produce a specific, dated, non-destructive penalty with a next tool?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Field spread gates | `apply_manure` runs `manureSetbackCheck`, `manureWinterSpreadAssessment`, frozen/rain checks (stage 5). |
| AU authority | `manureStorageAnimalUnits` = capacity / 25 = 0.04 AU/kg (`manure-management.ts:38-59`); a stockpile participates like any facility. |
| MMP threshold / fees | 500 AU, 25,000c initial, 15c/AU/yr (1,500-50,000) (`:17-25`, `:152-154`, `:340-353`); construction review at 1,000 AU (`compliance.ts:572-575`, `manure-management.ts:319-324`). |
| Night enforcement | `sweepMmpDeadlines` from `src/farmbench/engine/finance/lending-night.ts:129`: once-per-year late penalty (`mmp_penalized:<year>`), `MMP_ANNUAL_UPDATE_LATE` notice, regulator reputation, construction-review flag (`compliance.ts:626-720`). |
| Observation / alert | `manure:mmp_overdue` alert with years and cents, enabling `file_report` (`manure-storage.ts:1221-1245`); observation `mmp` block (`observe.ts:3238-3258`). |
| Exact symbols | `sweepMmpDeadlines`, `mmpCadenceView`, `manureStorageAnimalUnits`. |

## Trace

1. Design capacity plus herd decides AU; 500 AU triggers the plan, 1,000 AU the construction review.
2. The lending Night posts the late penalty once per due year with a dated notice and reputation effect.
3. The alert names outstanding years and the filing tool.

## What holds

- Exact constants from one AU authority.
- Real once-only penalties with dated notices and next tools.

## Gaps

- Registering a stockpile is the only route to raising design AU, and the provider schema cannot express `capacityKg` (MNP-STK-01).

## Finding links

MNP-STK-01 (High).
