# Dead-stock and disposal farmer — agent readiness audit (v6)

**Persona:** mortality manager. Edge is prompt, legal disposal inside severity-scaled deadlines.
**Assigned prompt:** `prompts/scenario-prompts/69-dead-stock-disposal-farmer.md`

**Verdict: Partially functional.**
- Technical support: both disposal handlers clear the shared duty, and Night compounding is wired into finance. But there is no read-only inspection preview, and two Night waste authorities can each post liability for the same missed collection/spill.
- Economic result: **not established** (source-only).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1` (the sole ruleset), default opening, 365 days. No runtime probe authorized.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `predationToolEntries`, `animalCareToolEntries`, `operationsToolEntries` → `husbandry_task task=dispose` / `manage_predation action=dispose` → `livestock-husbandry.ts` disposal clock + `waste-system.ts` → Night `disposalCompoundingNight` / `advanceWasteNightTick` / `advanceWasteInspectionNight` → observation → ledger/NAV → invariants.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Deadlines | fully functional | [stage-2-deadlines.md](stage-2-deadlines.md) |
| 3 | Method choice | fully functional | [stage-3-method-choice.md](stage-3-method-choice.md) |
| 4 | Compounding | fully functional | [stage-4-compounding.md](stage-4-compounding.md) |
| 5 | Pathogen risk | fully functional | [stage-5-pathogen-risk.md](stage-5-pathogen-risk.md) |
| 6 | Inspection | partially functional | [stage-6-inspection.md](stage-6-inspection.md) |
| 7 | Profit | not verifiable (economic) | [stage-7-profit.md](stage-7-profit.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| DS-04 | Medium | No read-only inspection preview; `wasteInspectionOutcome`/`sampleWasteDutiesForInspection` run only in the Night automation pass, and two Night authorities (`advanceWasteNightTick` from lending, `advanceWasteInspectionNight` from automation) can post separate liabilities/notices for the same missed collection or spill | `src/farmbench/engine/waste-system.ts#advanceWasteNightTick`, `#advanceWasteInspectionNight` (in `automation.ts`), `#wasteInspectionOutcome` |
| DS-02b | Low | The observation `disposal` slice's `enablingTool` is `manage_livestock`, which has no dispose action (real entries: `husbandry_task task=dispose`, `manage_predation action=dispose`) | `src/farmbench/engine/observe.ts` disposal slice |

Resolved / not reproduced: DS-01 (both handlers write the shared dispose duty via `recordDisposalCareTask`/`pairedDisposalClear`), DS-02's slice existence, DS-03 (no ruleset gate inside `advanceDisposalCompounding`; the doc comment is stale). See [verification.md](verification.md).
