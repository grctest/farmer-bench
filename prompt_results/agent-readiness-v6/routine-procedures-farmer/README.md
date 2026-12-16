# Routine-procedures farmer — agent readiness audit (v6)

**Persona:** stockmanship technician. Edge is done-right handling: dehorn, castrate, tag, hoof trim, dental with skilled operators and bounded seeded outcomes.
**Assigned prompt:** `prompts/scenario-prompts/68-routine-procedures-farmer.md`

**Verdict: Partially functional.**
- Technical support: procedures are registered, skill-gated, paid, seeded and bounded, and a clean procedure history now changes realized sale price. Complications write withdrawal and follow-up fields, but the follow-up has no reader.
- Economic result: **not established** (source-only; no authorized fixed-seed probe).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365 days; detail `individual` by default. No runtime probe.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `livestockToolEntries`, `manageLivestockHusbandry`, `workforceToolEntries` → `routine-husbandry.ts` → Night herd tick → welfare/sale/observation → ledger/NAV/invariants.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Skill gating | fully functional | [stage-2-skill-gating.md](stage-2-skill-gating.md) |
| 3 | Execution | fully functional | [stage-3-execution.md](stage-3-execution.md) |
| 4 | Downstream reads | fully functional | [stage-4-downstream-reads.md](stage-4-downstream-reads.md) |
| 5 | Vet interplay | fully functional | [stage-5-vet-interplay.md](stage-5-vet-interplay.md) |
| 6 | Complication costs | partially functional | [stage-6-complication-costs.md](stage-6-complication-costs.md) |
| 7 | Profit | not verifiable (economic) | [stage-7-profit.md](stage-7-profit.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| RP-02 | Medium | `followUpDueDay` is written on a complication but has no reader, alert or enabling tool | `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` |
| RP-03 | Low | The handler keeps its own swine species-denial set instead of calling the engine's `procedureAllowsSpecies`, so handler and engine can disagree; procedure and treatment ids derive from retained-record maxima | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry` |

Resolved / not reproduced: RP-01 (`procedureAdjustedSaleCents` is live in sale pricing; score-only invariant, `SKILL_TOO_LOW` enabling tool and caller-`skill` filtering were also fixed). See [verification.md](verification.md).
