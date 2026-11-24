# Species-chore steward farmer — agentic readiness audit (v4)

## Scope

One narrow strategy over a 365-day season on the public tool surface: a chore steward registering species detail for poultry, small-ruminant and guardian-dog herds and performing brooder, litter, egg-collection, hoof, parasite and guardian-walk chores on schedule. Disease diagnostics, ration formulation, breeding and marketing are out of scope except where a chore touches them.

This is a **fresh current-state re-analysis**. v3 `species-chore-steward-farmer/` was read in full (README, seven stages, findings-and-fixes), with `CHANGELOG.md` and `lat.md/agent-readiness.md` consulted for later fixes. Every cited symbol was re-opened; the chore execution, registration, alerts and care-ledger seams were re-verified with a seed-1 probe.

## Method

1. Read prompt 76 and all seven v3 stage docs; preserved stage filenames and re-derived each finding.
2. Re-verified the v3 "no missing tools / no crashes" baseline in current source: `registerSpeciesDetail`, `performSpeciesChore`, `speciesChoreAlerts` (`src/farmbench/engine/species-husbandry.ts:88-280`), `care.ts`, `predation.ts`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (no species-chore step), and `src/farmbench/tools/registry/species-husbandry.ts`.
3. Seed-1 probes through `createRun({ seed: '1' })` → `createSession` → `invokeTool` (no provider) confirmed: `register_species_detail` OK; `perform_species_chore {choreId:'collect_eggs'}` OK with `costCents: 700`; `get_species_status` reports `eggsCollectedDozens: 5` for a 60-hen flock. Probes are under `/tmp/opencode/v4-probe2.ts`. A 365-day chore-vs-neglect payoff run was **not re-executed**.

## Fresh bottom line

**What works (carried forward, re-verified).** The tech tree is reachable: registration, all six paid chores, species gates, the predation seam, the care ledger and egg sales are exposed through public tools, with no missing tool or crash found. Post-v2 remediation remains present: fallback/exported schemas expose `herdId`, `choreId`, `speciesId`, `controlId`, `permit`; `get_species_status` is a read-only tool; night domain passes run on owner-only farms; notice ids are deduplicated.

**Still open (no v3 fix landed).** The paid egg chore is ~5× uneconomical (700 c buys 5 eggs ≈130 c) and redundant with free nightly layer accrual (MC/SC-01). Litter/brooder/hoof/parasite/walk stamps remain inert with no decay, consumer or night pass (SC-02/05). The guardian-dog walk still has no effect on predation risk (SC-03). Chores still never stamp the care ledger, so a chore-perfect herd starves if feed/water are zero (SC-04). Alerts remain registration-gated, exclude `collect_eggs` and hide cost/health effects (SC-06). Registration still errors on repeat despite being described as idempotent (SC-07). No chore payoff exists in the unprofitable seed-1 reference year (SC-08).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| SC-01 | High | still-open | `collect_eggs` costs 700 c for ~5 eggs; free nightly accrual already supplies eggs |
| SC-02 | Medium | still-open | Litter/brooder/hoof/parasite/walk state inert: no decay, consumer or night pass |
| SC-03 | Medium | still-open | `walk_guardian_dogs` has no effect on predation risk |
| SC-04 | Medium | still-open | Chores never stamp the care ledger; chore-kept herds still starve |
| SC-05 | Low | still-open | No species-chore night pass; missed chores unpunished |
| SC-06 | Low | still-open | Alerts registration-gated, skip `collect_eggs`, omit cost/health effect |
| SC-07 | Low | still-open | Registration described idempotent but errors on repeat; chores auto-register |
| SC-08 | Info | still-open | Reachability confirmed; profitability + `buy_livestock` description gap remain |
| — | — | FIXED (verified) | Tool reachability, schema vocabulary, read-only status tool, owner-only night passes, notice dedup |

## Document map

| Stage | Document |
|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Registration | [stage-2-registration.md](stage-2-registration.md) |
| 3. Chore execution | [stage-3-chore-execution.md](stage-3-chore-execution.md) |
| 4. State effects | [stage-4-state-effects.md](stage-4-state-effects.md) |
| 5. Alerts | [stage-5-alerts.md](stage-5-alerts.md) |
| 6. Predation interplay | [stage-6-predation-interplay.md](stage-6-predation-interplay.md) |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) |
| Ranked findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Severity legend

- **High** — breaks strategy viability or wastes material paid actions. **Medium** — promised effect missing/inert/disconnected. **Low** — correctness/observability/doc gap. **Info** — verified working behaviour or externally constrained item.
- Status relative to v3, re-derived against current source: FIXED / still-open / NEW / REGRESSED. All v3 findings here are still-open; no v3 fix landed for this persona.
