# Stage 4 - Compliance and deadlines

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does a lagoon over 1,000 AU trigger the construction review, does the MMP annual fee cadence apply, and does a missed deadline post a specific, dated, non-destructive penalty with a next tool?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| AU authority | `manureStorageAnimalUnits = design capacity / 25 kg-per-head-day` = 0.04 AU/kg (`src/farmbench/engine/manure-management.ts:38-59`); so a 12,500 kg lagoon = 500 AU and 25,000 kg = 1,000 AU. |
| MMP threshold / fees | 500 AU, 25,000c initial, 15c/AU/yr (min 1,500, max 50,000) (`:17-25`, `:152-154`, `:340-353`). |
| Construction review | `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1_000` and `CONSTRUCTION_REVIEW_PENALTY_CENTS = 25_000` (`src/farmbench/engine/compliance.ts:572-575`); required at >= 1,000 effective AU (`manure-management.ts:319-324`), 25,000c permit fee (`:386-398`). |
| Status | `manureManagementStatus` (`:216-337`); `get_mmp_status` (`tools/registry/compliance.ts:778`). |
| Cadence | `mmpCadenceWindow` (`:106-150`), `mmpCadenceStatus` (`:160-188`), `mmpCadenceView` (`manure-storage.ts:1289-1365`). |
| Night enforcement | `sweepMmpDeadlines` in `src/farmbench/engine/finance/lending-night.ts:129`: posts the late penalty once per due year (`mmp_penalized:<year>`), emits `MMP_ANNUAL_UPDATE_LATE`, adjusts regulator reputation, and flags a missing construction review (`compliance.ts:626-720`). |
| Observation / alert | `manure:mmp_overdue` alert with years and cents, enabling `file_report` (`manure-storage.ts:1221-1245`); observation `mmp` block (`observe.ts:3238-3258`). |
| Exact symbols | `CONSTRUCTION_REVIEW_AU_THRESHOLD`, `sweepMmpDeadlines`, `mmpCadenceView`, `manureStorageAnimalUnits`. |

## Trace

1. Lagoon design capacity contributes AU; the herd adds AU; the max decides applicability.
2. Above 500 AU the plan and fees apply; at 1,000 AU the construction review and its fee apply.
3. The Night sweep posts late-update penalties once per year and checks the construction review, both with notices and reputation effects.
4. The alert names the outstanding years and points at `file_report`.

## What holds

- Exact published constants from one AU authority.
- Real once-only penalties with dated notices and next tools.
- Construction review is enforced for a lagoon at 1,000 AU.

## Gaps

- Registering a lagoon is the only way to raise the design AU, and the provider schema cannot express `capacityKg` (MNP-LAG-01) - so a native caller cannot reach the review threshold deliberately.

## Finding links

MNP-LAG-01 (High).
