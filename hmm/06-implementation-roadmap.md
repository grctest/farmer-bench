# Implementation roadmap to a finished state

> Location: `/workspace/farmer-bench/hmm/`.

Backlog ids refer to [05-prioritized-backlog.md](./05-prioritized-backlog.md); finding ids to [01-critique.md](./01-critique.md); grades to [02-report-card.md](./02-report-card.md).

## What "finished" means for this project

A finished FarmBench is one where a stranger can answer these questions from committed artifacts alone:

1. **Is a score trustworthy?** The seal binds what it certifies, publication gates pass on real evidence, and no registered refusal is mistaken for a harness fault.
2. **Is the physics honest?** One tick = one quarter day everywhere; no lost book value; no second authority for one quantity.
3. **Is everything wired and functional?** Every engine subsystem has its consumers, every published value has a surface, every decision point is reachable, and every desk is playable end to end. (Economic viability is explicitly *not* part of "finished": the operator has deferred profitability tuning to a later program - see Phase 6.)
4. **Is the game playable and legible?** Every engine value that matters has a surface, every refusal has a reason and a route, every number says settled vs estimate.
5. **Is it ready to be tuned?** Every economic magnitude is catalog-driven, single-authority and provenance-tagged, so the later profitability/calibration pass is a reviewed data change rather than a rewrite. External calibration itself is deferred with the tuning program.

## Sequencing principles

- **Integrity before realism.** A perfect simulator behind an untrustworthy seal produces untrustworthy rankings.
- **Crashes and mints before cosmetic wrongness.** A crash or a value mint invalidates every run it touches.
- **One class of bug at a time.** The 4×/day cluster is fixed as one systematic sweep with a conservation test per domain, not 20 ad-hoc patches.
- **Functionality before economics.** Every system must work and be wired correctly before any economic value is tuned. Economic magnitudes are kept catalog-driven and single-authority so the later tuning pass is safe (P2-11).
- **Wiring before more content.** A published engine value with no consumer is unfinished work; close the projection/dead-wiring gap before adding new mechanics.
- **UI follows the projection audit, not the other way round.** Fix the Elysia/protocol projection once, then the Astro surfaces read what is actually published.

## Phase 0 - Truth baseline (week 1, farmbench)

Entry: nothing. Exit: a recorded state of the world.

1. Run the full `check` aggregate and record which gates are red (expect the release gate red via P0-04).
2. Freeze the current doc-code drift list (G6) as failing doc-assertion tests: seed-mode default, batch semantics, notice caps, seal claims, `-0`, version, cache invalidation.
3. Add the *static* result-code extraction test (P0-11) - it will fail loudly at first, listing every unregistered literal.
4. Re-sweep the queued in-flux reports (`extra-prompts/information/09,13-17`, `integrity/01-06`) and fold them in.

## Phase 1 - Integrity and exploits (weeks 1-2, P0)

Entry: Phase 0 recorded. Exit: a deliberately tampered artifact, a transplanted seal, a moved data dir and a forged operator file all fail verification; no handler refusal is classified as a harness error; the known crash and mint paths are closed.

- **Sealing** (farmbench): P0-07, P0-08, P0-09, P0-10.
- **Publication** (farmbench): P0-04, P0-05, P0-06, P2-02 (V10 verifier).
- **Boundary** (farmbench): P0-11, plus schema/dispatch parity (`dry_run`, D5).
- **Crashes**: P0-12, P0-13, P0-14, P0-15, P0-16, P0-17.
- **Mints and bypasses**: P0-18 … P0-36.
- **Tests (outside src, but required for exit)**: one failing-before/passing-after regression per P0 id.

Grade effect: Publication gate D → A-; Sealing C → A-; Result codes C- → A; overall ~B → A-.

## Phase 2 - Simulation correctness (weeks 2-5, P1)

Entry: Phase 1 exit. Exit: each domain has a conservation test over a full reference year - water, nutrients, herd value, honey mass, ledger↔state - and the 4×/day sweep is done.

- **Sweep 1: the 4× cluster** (P1-01 … P1-08, plus the soil N, tile, smoke, bloom-overlap, blowout reports). Method: for each domain, enumerate the daily rates, assert they are applied once per day (or explicitly per quarter-day with a matching divisor), and add a per-domain annual-budget test.
- **Sweep 2: value conservation** (P1-09, P1-10, P1-16, P1-41, plus the honey/livestock write-off reports): every head or lot removed must move book value and post a matching ledger entry.
- **Sweep 3: unit boundaries** (P1-11, P1-13, P1-27, P1-40, P1-39): days↔ticks, months↔run-days, acres↔ha, one-based↔zero-based ordinals - one shared conversion helper per concept.
- **Sweep 4: finance** (P1-17 … P1-26): one debt authority, one tax year, one prepayment account, one overdue policy.
- **Sweep 5: unreachable-but-calibrated** (P1-42 … P1-46): either make the threshold reachable or publish it as declared-only metadata (the project already has that pattern for extremes).

Grade effect: Simulation pillar B → A-; Spatial B- → A-; Livestock B- → A-; Apiary C+ → A-.

## Phase 3 - Evidence and ranking honesty (weeks 4-8, P2 + farmbench)

Entry: Phases 1-2 largely done. Exit: a ranking cannot be gamed by self-asserted or proxy evidence, and every run's provenance is comparable.

1. **Ranking honesty** (P2-02, P2-10): independent V10 verifier; rankability rejects mixed provenance/ruleset/cell-size/fidelity.
2. **Evidence hardening** (P2-04, P2-05, P2-06, P2-07): performance labels required; V8 from band evaluation; persona lanes measured; executed exploit probes run real strategies.
3. **Horizon decision** (P2-09): extend the horizon, add a multi-season mode, or publish the 365-day boundary in every report that mentions perennials/winter wheat. Recommended: keep 365 as the scored default and add an unscored multi-season mode for realism audits.
4. **Tuning readiness** (P2-11): migrate hard-coded economic literals into the catalog, complete the provisional/source registers, and add a test that no economic constant is defined outside the catalog authorities.

Grade effect: Benchmark/evidence pillar C+ → A- (for the functionality scope; calibration remains deferred).

## Phase 4 - Full-stack UX (weeks 3-10, parallel, P3)

Entry: can run in parallel with phases 2-3 because it is mostly `src/_astro` and `src/_elysia`. Exit: each desk has an audit checklist (below) with no High gaps.

1. **U11 projection audit first** (elysia): diff every `Observation`/`TurnContext` field against rendered components; fix the biggest misses in one pass (cure clock, grade, clamp days, NPC demand, beneficial views, poultry actions, runoff, weather on desk, withdrawal clocks).
2. **Desk-by-desk checklist** (astro): for each desk, answer - value visible? unit? settled vs estimate? refusal reason + route? receipt? history? accessibility? no raw ids? The gameplay_ux corpus already contains the per-desk answers; work it by desk (Market, Animals, Dairy, Apiary, Crop, Equipment, Finance, Land, Contracts, Programs, Processing, Water, People, Info, History).
3. **Global fixes that close many findings**: one receipt component (P3-U2), one "not published" primitive (U3), one tool-name→label map (U4), one clock component (U5), axe/360/44px pass (U7), glossary/copy batch (U8), recap sections (U10).
4. **Accessibility is a gate, not a phase**: add the axe and 360 px checks to CI as hard failures.

## Phase 5 - Release (week 10+)

Exit criteria (all must hold):

- `bun run check` green, including release and nightly with `--require-minimums`.
- Publication gate passes `strict` on a real season.
- Every engine value flagged by the projection audit has a surface or a documented "not published" reason.
- No open P0; P1 items either fixed or documented as accepted with a waiver that expires.
- `lat.md` doc assertions green (no drift).
- The queued in-flux report files re-swept and closed.

## Phase 6 - Deferred: economics and calibration tuning (later, by product decision)

Explicitly out of the current queue. Entry: Phase 5 complete, plus D-01 lanes built on the existing lens harness. Work: build fixed-seed economics lanes per enterprise, then run the profitability tuning pass that swaps catalog/engine economic values until the reference year and every lane are profitable within band, then close the calibration blockers with retrieval-backed sources. The prerequisite is already in the active plan as P2-11, so this phase starts from clean, centralized constants rather than a scavenger hunt.

## Parallel tracks and owners

| Track | Folder | Phases |
|---|---|---|
| Engine correctness | `src/farmbench/engine` | 1-3 |
| Runner/season/validity | `src/farmbench/{runner,season,validity,providers}` | 1-3 |
| Tools/boundary | `src/farmbench/tools` | 1, 4 (U9) |
| Dashboard server | `src/_elysia` | 4 |
| Web client | `src/_astro` | 4 |
| Catalog/calibration | `src/farmbench/catalog` + operator data | 3, 5 |

## Risk register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Fixing one authority breaks goldens | High | Medium | Regenerate goldens only with the checked golden-update trailer and a changelog comparability note (the gate already enforces this). |
| The economics lanes expose that most enterprises are unprofitable | High | High (product) | That is a finding, not a failure - rebalance with the same evidence rather than hide it. |
| 4× sweep changes every baseline hash | High | Medium | Land as one reviewed physics change with a reference-year regeneration and a documented comparability break. |
| UI program never converges | Medium | High | Drive from the projection audit and the per-desk checklist; close classes of findings with shared components, not one-offs. |
| Report corpus keeps growing (Playwright) | High | Low | Re-sweep by folder mtime at each phase boundary; treat reports as spec, not authority. |
| Calibration stalls on operator data | Medium | Medium | Publish the blocker list; ship code-side improvements meanwhile. |

## How this changes the report card

| Milestone | Expected overall grade |
|---|---|
| Today | **B** (≈2.90) |
| After Phase 1 | **A-** |
| After Phases 2-3 | **A** |
| After Phases 4-5 | **A / A+** - A+ in the current scope means every subsystem functional and correctly wired, the trust chain verified, and the UI complete. Phase 6 (economics/calibration) is a separate later program and does not change this grade. |
