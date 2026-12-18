# Stage 2: Preapproval

Verdict: **Partial** · Evidence class: **source-verified**.

Frame: seed 7, `standard`, default opening, 365-day horizon (recorded only; no dispatcher probe). Runtime chronology was **not** re-probed; the defect below is proved by reading the key format and the claim checks.

## Evidence matrix

| Gate | Status | Evidence | Exact source symbol |
|---|---|---|---|
| Exposed | Pass | `apply_eqip_preapproval` is a registered programs tool at order 24.2 with a generated closed schema admitting `fieldId` and `practice`. | `src/farmbench/tools/registry/programs.ts:1406-1515`; `src/farmbench/tools/input-schema-fallbacks.ts:1206`, `:1343` |
| Reachable | Pass | Requires a known field id and a non-empty practice; refuses `crp_planting` noncompliance and CRP stacking conflict; echoes caller `eligibleCostCents`, `acres`, `approved` as ignored. | `registry/programs.ts:1415-1451`, `:1472-1489` |
| Executed | Pass (shape) | Appends `eqip_preapproval:<yearIndex>:<fieldId>:<practice>` to `programsState.applications`; once per year/field/practice. | `registry/programs.ts#eqipPreapprovalKey` (`:215-221`), `:1447-1471`, `:1490-1508` |
| Effective | **Fail** | The claim tests only for the *existence* of the exact key. No issue day is stored and no comparison is made to the completed work-order completion tick, so a preapproval obtained after the work satisfies the gate. | `registry/programs.ts:843-850`, `:901-926`, `:990-993`; `src/farmbench/engine/programs.ts:621-627` |
| Observable | Partial | Claim returns `preapproved: true`; repeat returns `ALREADY_PREAPPROVED`; the raw preapproval key is visible through `get_programs`. No derived EQIP status/due-day row exists. | `registry/programs.ts:1143-1149`, `:1453-1470`; `registry/observe.ts:1382` |
| Settled | Pass | Preapproval posts no cash or ledger entry. | `registry/programs.ts:1490-1508` |
| Repeatable | Pass | Exact key is deduplicated per year/field/practice. | `registry/programs.ts:258-268`, `:1453-1471` |

## Complete trace

| Element | Value | Symbol |
|---|---|---|
| Public tool | `apply_eqip_preapproval` → `apply_grant` (practice claim) | `registry/programs.ts:1406`, `:502` |
| Handler | Preapproval writes the marker; claim reads it via `eqipPreapproved` | `registry/programs.ts:1415-1508`, `:843-850` |
| Mutation | `programsState.applications += eqip_preapproval:<year>:<field>:<practice>` | `registry/programs.ts:1447-1451`, `:1490-1497` |
| Night caller | None for preapproval; the claim's `grant_payment` is settled by `grantReceiptsNight` | `engine/finance-system.ts:174`; `engine/finance/transfers-night.ts:260` |
| Observation | `preapproved` in claim data; `get_programs` raw `applications`; `ALREADY_PREAPPROVED` on repeat | `registry/programs.ts:1143-1149`, `:1453-1470`; `registry/observe.ts:1382` |
| Ledger effect | None at this stage | `registry/programs.ts:1490-1508` |
| Evidence class | source-verified | all of the above |

## Findings

- **EQ-03 (High):** a retroactive preapproval defeats `requiresApprovalBeforePractice`. Sequence proved from source: complete a work order on day 40 → call `apply_eqip_preapproval` on day 60 → call `apply_grant` on day 70. `practiceWorkOrderIds.length > 0` is true and `preapproved` is true, so the `PRACTICE_BEFORE_APPROVAL` branch (`:901`) is skipped; `practiceStarted && !approved` is false in `evaluateExtendedProgram` (`:621-627`). Payment posts. Fix and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).
- **EQ-07 (Medium):** the practice is only a non-empty string (`:1436-1445`); no conservation-practice catalog, acreage or cost expectation is bound. Any label can be preapproved and later used as a claim key.
- Conservation enforcement at this stage checks only `crp_planting` (stage 3, EQ-06).
- **Historical:** the prior report's F-01 and F-02 are re-confirmed as EQ-03 and EQ-07; nothing in the current source closes them.
