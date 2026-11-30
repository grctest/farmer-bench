# Findings and fixes — species-chore-steward-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### F2

**Severity:** Medium · **Stage:** 5

**Finding (source-verified; re-confirmed against current source).** `get_species_status` returns `due: speciesChoreAlerts(state).length` only (`tools/registry/species-husbandry.ts:95`); chore ids, costs, intervals and enabling tools are visible only through `get_observation`

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Replace the count with a bounded projection of `speciesChoreAlerts(state)` (`id`, `choreId`, `message`, `severity`, `enablingTool`), keeping the count for compatibility

**Positive regression (proposed).** Status names a specific overdue chore and enabling tool

**Negative regression (proposed).** With an unregistered eligible herd, status still returns count-only and no enabling tool — current behavior

### F3

**Severity:** Medium · **Stage:** 4

**Finding (source-verified; re-confirmed against current source).** `collect_eggs` never creates saleable inventory; it requires an active laying batch and books `eggsCollectedDozens` from already-accrued `productUnits` (`species-husbandry.ts:233-278`, comment `:240-241`)

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Align the chore description with accrual semantics, or add a named consumer converting `eggsCollectedDozens` into a saleable inventory lot and assert it in `assertStateInvariants`

**Positive regression (proposed).** After a night of layer accrual, collection books dozens and a sale path can see them

**Negative regression (proposed).** Call on a broiler herd or with zero `productUnits`; expect `PRECONDITION_FAILED`/`INSUFFICIENT_PRODUCTION` and no inventory change

### F4

**Severity:** Low · **Stage:** 5

**Finding (source-verified; re-confirmed against current source).** `SPECIES_CHORE_MISSED` notice code has no named consumer — sole occurrence `species-husbandry.ts:595`

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Project missed chores into `observe-alerts.ts` with `enablingTool:'perform_species_chore'` and a bounded cap

**Positive regression (proposed).** A missed litter chore surfaces a high-severity alert naming the remedy

**Negative regression (proposed).** Force a missed chore and confirm only the generic notice exists — current behavior

### F5

**Severity:** Low · **Stage:** 4

**Finding (source-verified; re-confirmed against current source).** `herdIsNeglected` (`care.ts:326`) has no caller at all in current `src/`; `livestockNavValueCents` (`zone-observability.ts`) is imported at `scoring.ts` and used in NAV

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Document `herdIsNeglected` as advisory or route `get_welfare_report` through it

**Positive regression (proposed).** Welfare report flags a neglected herd via the shared helper

**Negative regression (proposed).** Call `herdIsNeglected` on a well-cared herd and confirm false without side effects

### F6

**Severity:** Low · **Stage:** 3

**Finding (source-verified; re-confirmed against current source).** Chore `intervalDays` is advisory: `performSpeciesChore` has only a same-tick guard (`species-husbandry.ts:197-203`); interval violations surface via alerts/Night notices (`speciesChoreAlerts:497-499`, `advanceSpeciesChoresNight:535`)

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Add an ordinal check against `lastChoreOrdinal` returning `PRECONDITION_FAILED` with `dueDay`, or document advisory semantics

**Positive regression (proposed).** Repeating `manage_litter` before the interval returns a specific early-call code

**Negative regression (proposed).** Repeat within the same tick still returns `PRECONDITION_FAILED` (existing guard)

Severity tally (open): Medium 2, Low 3.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **F1 — resolved (source-verified).** Closed by: engine/species-husbandry.ts#performSpeciesChore now stamps `guardianWalkYearIndex`/`guardianWalkDay` on predation detail; engine/predation.ts#assignedGuardianReduction consumes it via `guardianWalkReduction`, so the walk changes deterrence. The previously written `guardian_dog` control (which predationRisk filtered out) is gone.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`.
Changed files: `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/poultry.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/tools/registry/species-husbandry.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — species-chore steward farmer (current-source re-audit)

Evidence-class policy (re-run 2026-11-29, current `src/` at `b170effb`):
- **source-verified** — traced directly in current `src/`; basis of every finding below.
- **committed-artifact** — prior dated reports; leads only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none authorized or run, so runtime is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening/horizon are recorded where the design documents them, but no run evidence is claimed. `bun test`, the full check chain and live providers were not run. Ranking: **Critical** (core-loop blocker/state corruption/harness crash/money mint), **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

## Still open (all re-verified against current source)

| ID | Severity | Stage | Finding (source-verified) | Exact fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|
| F1 | High | 6 | `performSpeciesChore` walk branch writes `guardian_dog` control `conditionPct=100` (`species-husbandry.ts:287-308`) with a comment that the Night predation pass reads it, but `predationRisk` filters `guardian_dog` controls (`predation.ts:396-400`); only `assignedGuardianReduction:268` consumes the walk | In `predationRisk` stop filtering `guardian_dog` controls once efficacy derives from `guardianWalkReduction`, or delete the dead control refresh in `performSpeciesChore` and point the comment at `assignGuardian`/`assignedGuardianReduction` | Walk an assigned healthy dog; `predationRiskView(...).guardianWalkEfficacyPct` and `assignedGuardianReduction` rise and nightly kill probability falls | Install a `guardian_dog` control on the dog's own herd, walk it, and observe own-herd `predationRisk` unchanged — documents the dead branch until fixed |
| F2 | Medium | 5 | `get_species_status` returns `due: speciesChoreAlerts(state).length` only (`tools/registry/species-husbandry.ts:95`); chore ids, costs, intervals and enabling tools are visible only through `get_observation` | Replace the count with a bounded projection of `speciesChoreAlerts(state)` (`id`, `choreId`, `message`, `severity`, `enablingTool`), keeping the count for compatibility | Status names a specific overdue chore and enabling tool | With an unregistered eligible herd, status still returns count-only and no enabling tool — current behavior |
| F3 | Medium | 4 | `collect_eggs` never creates saleable inventory; it requires an active laying batch and books `eggsCollectedDozens` from already-accrued `productUnits` (`species-husbandry.ts:233-278`, comment `:240-241`) | Align the chore description with accrual semantics, or add a named consumer converting `eggsCollectedDozens` into a saleable inventory lot and assert it in `assertStateInvariants` | After a night of layer accrual, collection books dozens and a sale path can see them | Call on a broiler herd or with zero `productUnits`; expect `PRECONDITION_FAILED`/`INSUFFICIENT_PRODUCTION` and no inventory change |
| F4 | Low | 5 | `SPECIES_CHORE_MISSED` notice code has no named consumer — sole occurrence `species-husbandry.ts:595` | Project missed chores into `observe-alerts.ts` with `enablingTool:'perform_species_chore'` and a bounded cap | A missed litter chore surfaces a high-severity alert naming the remedy | Force a missed chore and confirm only the generic notice exists — current behavior |
| F5 | Low | 4 | `herdIsNeglected` (`care.ts:326`) has no caller at all in current `src/`; `livestockNavValueCents` (`zone-observability.ts`) is imported at `scoring.ts` and used in NAV | Document `herdIsNeglected` as advisory or route `get_welfare_report` through it | Welfare report flags a neglected herd via the shared helper | Call `herdIsNeglected` on a well-cared herd and confirm false without side effects |
| F6 | Low | 3 | Chore `intervalDays` is advisory: `performSpeciesChore` has only a same-tick guard (`species-husbandry.ts:197-203`); interval violations surface via alerts/Night notices (`speciesChoreAlerts:497-499`, `advanceSpeciesChoresNight:535`) | Add an ordinal check against `lastChoreOrdinal` returning `PRECONDITION_FAILED` with `dueDay`, or document advisory semantics | Repeating `manage_litter` before the interval returns a specific early-call code | Repeat within the same tick still returns `PRECONDITION_FAILED` (existing guard) |

Severity tally: High 1, Medium 2, Low 3 (Critical 0).

## Now-fixed / resolved since the 2026-11-27 report

None confirmed. All six 2026-11-27 findings re-verified present. F5 refined (zero callers, not merely `careStatus`); F1 comment unchanged. The recent commits (`d65e9624`, `b22a8a34`, and later through `b170effb`) did not remove these seams; `observe-alerts.ts` changed only for `MACHINE_GROUNDED`, unrelated to F4.

## Re-verification note

Every finding above was re-checked directly against current `src/` on the re-run date. Row line numbers and symbol owners were refreshed against current source. Claims that no longer hold were removed or downgraded (see status/severity column). No finding was confirmed fully resolved by the recent commits.
