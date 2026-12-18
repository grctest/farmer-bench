# Agent-readiness v6 re-audit — The species-chore steward farmer

**Overall verdict: Partially functional.**
**Technical support:** partially functional (the narrow chore tree is live end-to-end through the public tool surface, with six source-verified defects below).
**Economic viability:** **not established** in this audit. No runtime probe was authorized; a source-only audit must not claim runtime success. Generic scripted-year artifacts are not persona evidence (see Evidence classes).

This is a **source-first** audit of the CURRENT `src/farmbench` tree and the `lat.md/` implementation map. No tests, no check chain, no live model/provider, and no fixed-seed dispatcher probe were run. All material claims below are derived from current source reads.

## Scope and persona

One narrow strategy: register eligible poultry / small-ruminant / guardian-dog herds and perform brooder, litter, egg-collection, hoof, parasite, and guardian-dog-walk chores on schedule across a 365-day season, turning a profit through the paid-chore seam (litter, eggs, care stamps, predation freshness) rather than growth diagnostics, rations, breeding, or marketing.

## Parameters attached to every piece of evidence

| Parameter | Value used / observed | Source |
|---|---|---|
| Ruleset | `realism_v1` (single mode) | `src/farmbench/engine/run-config.ts#resolveRunConfig`; `lat.md/livestock.md#Herds` |
| Livestock detail | `individual` (single mode) | `run-config.ts#resolveLivestockDetail` |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState`, opening `LIVESTOCK` = one layer herd `H-001`, 60 head | `scenario.ts:223-237` |
| Horizon | 365 days, 4 phases/day, 1,460 ticks | root `README.md`; `lat.md/scoring.md#Season orchestration` |
| Seed | **none** for this audit — fixed-seed dispatcher probe skipped (no explicit operator authorization). Committed reference artifacts use seed `3` but are generic, not persona-specific | prompt §1/§2; `lat.md/validity-evidence.md#Baselines` |
| Phases for mutation tools | `M/A/E`; Night pass is night-phase gated | `tools/registry/species-husbandry.ts`, `species-husbandry.ts#advanceSpeciesChoresNight` |

## Evidence classes (prompt §1)

- **source-verified** — re-derived from current source/docs in this session; can establish a defect or an impossibility, not runtime success.
- **committed-artifact** — a checked-in dated artifact (`docs/reference/scripted-year-baseline.json`); dated evidence, not proof that today's source behaves identically.
- **runtime-probed** — an executed, seeded dispatcher run. **None in this audit.**
- **historical** — a prior audit's claim used only as a lead.

## Findings summary (full detail in `findings-and-fixes.md`)

| ID | Severity | One-line | Current symbol |
|---|---|---|---|
| SC-01 | High | `mortality_pickup` charges 1,200¢ but is a paid no-op | `species-husbandry.ts:531,553-569` |
| SC-02 | Medium | Chore intervals are advisory; single `lastChoreId` dedup allows same-phase repeats by alternation | `species-husbandry.ts:296-311,121-172` |
| SC-03 | Medium | Species chores bypass the per-herd phase chore cap / overtime pricing | `species-husbandry.ts:275-595`; `herd-work.ts#recordDirectHerdChore` |
| SC-04 | Medium | `collect_eggs` mints a valued egg lot without the inventory/livestock_sales ledger posting the parallel `collect` and automation paths make | `species-husbandry.ts:420-449` |
| SC-05 | Low | Egg warm-storage haircut unreachable: minted lots carry no `holdingTempC` | `species-husbandry.ts:1040-1050`; `automation-effects.ts:294-312` |
| SC-06 | Low | `perform_species_chore` description still says "counting only, no saleable lot" | `tools/registry/species-husbandry.ts:48` |

**Resolved since prior audit** (do not re-report as open): the guardian-dog walk finding (no `guardian_dog` control written; `assignedGuardianReduction` consumes the persisted walk stamp) and the dead `advanceSpeciesChoresNight` caller (now live in `labor-system.ts#runNightDomainPasses`). See `findings-and-fixes.md#Resolved-since-prior-audit`.

## Document index

| File | Contents |
|---|---|
| `stage-01-orientation.md` | Orientation: `get_species_status`, `get_herd_status`, `get_welfare_report`, `get_observation`, guardian-dog reachability |
| `stage-02-registration.md` | `register_species_detail`: free enrollment, species gate, repeat refusal, implicit enablement |
| `stage-03-chore-execution.md` | `perform_species_chore`: schema, phase/species/cash gates, intervals, direct postings |
| `stage-04-state-effects.md` | Litter, brooder, egg lots, care stamps, health deltas and their consumers |
| `stage-05-alerts-and-night.md` | Due-work alerts, `get_observation`, `advanceSpeciesChoresNight`, Night effects on owner-only and hired-crew farms |
| `stage-06-predation-interplay.md` | `manage_predation` opt-in, `advancePredationNight`, guardian-walk freshness as persisted risk input |
| `stage-07-profit-and-repeatability.md` | 365-day chore economy, duplicate safety, settlement/NAV, technical vs economic result |
| `findings-and-fixes.md` | Severity-ranked findings, exact file/symbol fixes, positive + negative regressions, resolved items |
| `verification.md` | What was verified statically, what was not re-probed, symbol/line evidence map, check coverage |
