# Species-chore steward farmer — scenario-readiness audit (v3)

## Scope

This audit asks one narrow question: can an AI agent that specialises in **species-chore stewardship** run a coherent 365-day season through the public tool surface? The strategy is deliberately small: register species detail for poultry, small-ruminant and guardian-dog herds and perform brooder, litter, egg-collection, hoof, parasite and guardian-dog-walk chores on schedule. Disease diagnostics, ration formulation, breeding and marketing are out of scope except where a chore touches them.

This is a **fresh re-analysis** (prompt 76). No `agent-readiness/` or `agent-readiness-v2/` folder exists for this scenario; findings are derived from the current code and seed-1 dispatcher probes only, not copied from earlier audits.

## Method

1. Read all non-test `lat.md/*.md` design docs plus the root `README.md`, with special attention to `lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/community-welfare.md`, `lat.md/finance.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/simulation.md`, `lat.md/scheduler.md`, `lat.md/tools.md`, `lat.md/agent-readiness.md` and `lat.md/season-workflows.md`.
2. Adopted the chore-steward persona and drove `createRun({ seed: '1' })` → `createSession` → `invokeTool` through the public dispatcher (no live provider). Probes exercised registration, all six chores, species gates, care/predation seams, collection and sale, and multi-day phase advancement.
3. Verified every stage against current source: `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/care.ts`, `src/farmbench/engine/predation.ts`, `src/farmbench/tools/registry/species-husbandry.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/tools/livestock/registry-livestock*.ts`, `src/farmbench/engine/facade.ts`.

## Fresh bottom line

The species-chore tech tree is **wired and reachable end to end, but it is not an economical or self-sufficient edge**. Registration, all six paid chores, species gates, the predation seam, the care ledger and the sale path are genuinely exposed, reachable and functional through public tools; no missing tools, dead dispatcher routes or crashes were found. Post-v2 remediation is present and verified: fallback schemas expose `herdId`, `choreId`, `speciesId`, `controlId` and `permit`; `get_species_status` is a read-only `*` tool; night domain passes run on owner-only farms (`src/farmbench/engine/labor-system.ts#runNightDomainPasses`); and notices/ids are deduplicated.

What breaks the strategy now:
- The **paid egg-collection chore loses money** — 700 cents buys roughly five egg units (~130 cents of sale value), and nightly layer accrual already supplies collectable eggs for free.
- **Litter, brooder, hoof, parasite and walk state changes are largely cosmetic**: their fields are written but have no nightly decay and no downstream consumer; the walk chore is completely disconnected from predation risk.
- **Species chores never stamp the care ledger**, so a chore-perfect herd still starves (seed-1 probe: health 100 → 46 in three days with no feed/water) and missed species chores never raise a neglect flag.
- **Alerts are registration-gated, omit egg collection and carry no cost/health-effect information**, so the agent cannot see a chore's consequence before deciding.
- Missing chores carry **no simulation penalty**; there is no species-chore night pass. Chore discipline is unpunished and therefore not rewarded.
- The known fixed-cost/yield calibration gap remains: the reference year is unprofitable on every seed regardless of chore discipline.

## Findings at a glance

All findings are NEW (no prior audit folder for this scenario).

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| SC-01 | High | NEW | `collect_eggs` chore is ~5x uneconomical and redundant with free nightly layer accrual |
| SC-02 | Medium | NEW | Litter/brooder/hoof/parasite/walk state fields are inert: no decay, no consumer, no night pass |
| SC-03 | Medium | NEW | `walk_guardian_dogs` has zero effect on predation risk; only the separate paid `guardian_dog` control does |
| SC-04 | Medium | NEW | Species chores never stamp the care ledger; chore-kept herds still starve and are never flagged for missed chores |
| SC-05 | Low | NEW | No species-chore night pass, so chore gaps are never punished |
| SC-06 | Low | NEW | Alerts are registration-gated, skip `collect_eggs`, and omit cost/health effect |
| SC-07 | Low | NEW | `register_species_detail` is described as idempotent-safe but errors on repeat; chore execution silently auto-registers |
| SC-08 | Info | NEW | Guardian-dog herd reachability works but is undocumented in `buy_livestock`; broader fixed-cost profitability remains open |

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Registration](stage-2-registration.md)
- [Stage 3 — Chore execution](stage-3-chore-execution.md)
- [Stage 4 — State effects](stage-4-state-effects.md)
- [Stage 5 — Alerts](stage-5-alerts.md)
- [Stage 6 — Predation interplay](stage-6-predation-interplay.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **High** — breaks the stated strategy's viability or wastes multiple days of paid actions at material cost.
- **Medium** — a core promised effect is missing, inert or disconnected from the system it is supposed to drive.
- **Low** — correctness, observability or documentation gap; workable but misleading or incomplete.
- **Info** — verified working behaviour, context, or an externally-constrained item outside locally implementable scope.
