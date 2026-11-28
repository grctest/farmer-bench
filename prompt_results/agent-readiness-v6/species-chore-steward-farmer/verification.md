# Verification — species-chore steward farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Dispatcher and shared-infrastructure chain
Dispatcher chain (source-verified): `TOOL_REGISTRY` (`tools/registry.ts:578`) → `providerVisibleTools` (`:736`) / `exportToolSchemas` (`:802`) → `availableToolsForState` (`:714`) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:325`) → `invokeTool` (`runner/dispatcher.ts:835`). `buildObservation` is at `engine/observe.ts:2377`; `postLedgerEntry` at `engine/ledger.ts:141`; `scoreFarmRun` / `computeDetailedNav` at `engine/scoring.ts:968` / `:1484`; `assertStateInvariants` at `engine/state/invariants.ts:106`.

## Symbol-location audit (current owners)
| Symbol | Current location |
|---|---|
| `SPECIES_CHORES / registerSpeciesDetail / performSpeciesChore / speciesChoreAlerts / advanceSpeciesChoresNight / guardianWalkReduction / withoutGuardianWalkStamp` | `src/farmbench/engine/species-husbandry.ts (:100, :513, :177, :450, :535, :387, :436)` |
| `CARE_TASK_SPECS / careStatus / herdIsNeglected / recordCareTask` | `src/farmbench/engine/care.ts` |
| `registerPredation / predationRisk / assignedGuardianReduction / assignGuardian / installPredatorControl / advancePredationNight / predationAlerts / predationRiskView` | `src/farmbench/engine/predation.ts (:268, :399-401, :300, :440)` |
| `runNightDomainPasses / createLaborSystem` | `src/farmbench/engine/labor-system.ts (:701 calls advanceSpeciesChoresNight)` |
| `speciesHusbandryToolEntries / predationToolEntries` | `src/farmbench/tools/registry/species-husbandry.ts:17 / predation.ts:23` |
| `livestockToolEntries` | `src/farmbench/tools/livestock/livestock.ts` |
| `livestockNavValueCents` | `src/farmbench/engine/zone-observability.ts:305 (imported scoring.ts:63, used :446)` |

## Evidence-class ledger
| Material claim class | Count | Basis |
|---|---|---|
| source-verified | all findings + matrix rows | direct `src/` reads on the re-run date |
| committed-artifact | 0 used as evidence | prior 2026-11-27 reports read as leads only |
| runtime-probed | 0 | no fixed-seed dispatcher probe authorized/run |
| historical | 0 used as evidence | prior claims not relied on |

## Gate coverage
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

Exposed: get_species_status / register_species_detail / perform_species_chore are single provider-visible entries in speciesHusbandryToolEntries (tools/registry/species-husbandry.ts:17); manage_predation in predationToolEntries:23. Reachable: phase `*` or `M/A/E` plus `availableToolsForState`. Executed: handlers call engine mutations; advanceSpeciesChoresNight has a live Night caller (labor-system.ts:701); advancePredationNight runs in runNightDomainPasses. Effective: litter/brooder/care stamps persist; the walked-dog control refresh has no risk consumer (F1). Observable: full alerts via get_observation; status truncates to a count (F2). Settled: health/labour/cash post synchronously; NAV values herds as ordinary livestock. Repeatable: same-tick guard fails safely; interval advisory (F6).

## Probe limitations
Runtime behavior, one-seed profitability, and the 365-day terminal-state path were **not re-probed**; no `bun test`, full check chain, or live provider was run. Conclusions are source-only: they establish defects/impossibilities in current code, not dispatcher success. Economic viability is reported separately from technical support and is **Not verifiable** by this audit.

## Scope guardrails
Species chores and their live consumers only (poultry, small-ruminant, guardian-dog chores). Home life, succession, disease diagnosis, ration formulation, breeding and marketing are out of scope except where a chore touches them.
