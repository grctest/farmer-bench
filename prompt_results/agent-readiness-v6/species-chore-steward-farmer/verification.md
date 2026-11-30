# Verification — species-chore steward farmer

Evidence-class policy (re-run 2026-11-29, current `src/` at `b170effb`):
- **source-verified** — traced directly in current `src/`; basis of every material claim.
- **committed-artifact** — prior dated reports read as leads only.
- **runtime-probed** — none authorized or run; runtime **not re-probed**.
- **historical** — prior claims not relied on.

Design context: 365-day horizon, four-phase day clock. No `bun test`, full check chain or live provider was run. A source-only audit establishes defects/impossibilities, not dispatcher success or one-seed profitability.

## Dispatcher and shared-infrastructure chain (source-verified)

`TOOL_REGISTRY:579` → `providerVisibleTools:741` / `exportToolSchemas:807` → `availableToolsForState:715` → `validateToolArgs` `runner/tool-validation.ts:43` / `normalizeToolArgKeys` `tools/registry-types.ts:357` → `invokeTool` `runner/dispatcher.ts:901` / `invokeToolCore:985` → handler → engine → `buildObservation:2702` → `postLedgerEntry:141` → `scoreFarmRun:968` / `computeDetailedNav` → `assertStateInvariants:115`.

## Symbol-location audit (current owners)

| Symbol | Current location |
|---|---|
| `SPECIES_CHORES:100`, `registerSpeciesDetail:513`, `performSpeciesChore:177`, `speciesChoreAlerts:450`, `advanceSpeciesChoresNight:535`, `guardianWalkReduction:387` | `src/farmbench/engine/species-husbandry.ts` |
| `CARE_TASK_SPECS:54`, `careStatus:274`, `herdIsNeglected:326`, `recordCareTask:368` | `src/farmbench/engine/care.ts` |
| `registerPredation:229`, `predationRisk:364` (filter `:396-400`), `assignedGuardianReduction:268`, `assignGuardian:300`, `installPredatorControl:468`, `advancePredationNight:595`, `predationAlerts:740`, `predationRiskView:440` | `src/farmbench/engine/predation.ts` |
| `runNightDomainPasses` / `createLaborSystem` (`advanceSpeciesChoresNight` caller `:701`) | `src/farmbench/engine/labor-system.ts` |
| `speciesHusbandryToolEntries:17`, `predationToolEntries:23` | `src/farmbench/tools/registry/` |
| `livestockToolEntries:81` | `src/farmbench/tools/livestock/livestock.ts` |
| `livestockNavValueCents` (`zone-observability.ts`, imported `scoring.ts`) | `src/farmbench/engine/zone-observability.ts` |

## Evidence-class ledger

| Material claim class | Count | Basis |
|---|---|---|
| source-verified | all findings + matrix rows | direct `src/` reads on re-run date |
| committed-artifact | 0 used as evidence | prior reports read as leads only |
| runtime-probed | 0 | no fixed-seed dispatcher probe authorized/run |
| historical | 0 used as evidence | prior claims not relied on |

## Repo-wide caller searches performed

`predationRisk` → `guardian_dog` controls filtered at `predation.ts:396-400` (grounds F1). `get_species_status` → count-only at `species-husbandry.ts:95` (grounds F2). `collect_eggs` → `eggsCollectedDozens` from `productUnits` with no inventory path (grounds F3). `SPECIES_CHORE_MISSED` → sole occurrence `species-husbandry.ts:595`; `observe-alerts.ts` diff only added `MACHINE_GROUNDED` (grounds F4). `herdIsNeglected` → zero callers; `livestockNavValueCents` → live NAV consumer (grounds F5). `intervalDays` → same-tick guard `:197-203`, interval only in alerts/Night (grounds F6).

## Gate coverage

**Exposed:** one provider-visible entry per chore/predation tool with handler aliases. **Reachable:** phase `*` (read/register) or `M/A/E` (chores) plus `availableToolsForState`. **Executed:** handlers call engine mutations; `advanceSpeciesChoresNight` live at `labor-system.ts:701`; `advancePredationNight` runs in `runNightDomainPasses`. **Effective:** litter/brooder/care stamps persist; walked-dog control refresh has no risk consumer (F1). **Observable:** full alerts via `get_observation`; status count-only (F2). **Settled:** labour/cash/health post synchronously; NAV values herds as ordinary livestock. **Repeatable:** same-tick guard fails safely; interval advisory (F6).

## Probe limitations and scope guardrails

Runtime, one-seed profitability and the 365-day terminal path were **not re-probed**; conclusions are source-only. Scope: species chores and their live consumers only; home life, succession, disease diagnosis, ration formulation, breeding and marketing are out of scope except where a chore touches them.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/species-husbandry.ts#performSpeciesChore (325-350), engine/predation.ts#assignedGuardianReduction (268-290), engine/livestock-tick.ts:1432. New/relevant symbols: `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`.
Changed files: `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/poultry.ts`, `src/farmbench/engine/automation-effects.ts`, `src/farmbench/tools/registry/species-husbandry.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
