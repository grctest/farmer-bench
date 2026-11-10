# Implementation Holes — Next Wave (Post A–H Integration)

**Date:** 2026-11-10 (possible-actions wave integrated same day — see §7)
**Status:** integration closeout done (I-01..I-06) plus the possible-actions
A–F merge (§7); feature chunks A2–H2 below remain open. This doc still
supersedes `docs/implementation-holes.md` for forward planning.
**Baseline:** the A–H wave plus follow-up seams are integrated in the working
tree: 192 tools across 39 domain reference files, catalog hash
`21a3cfa3…`, and `lint`, `file-size`, `types`, `arch`, `orphans`, `catalog`,
`realities:check` and `checklist:check` pass. The no-op goldens were
regenerated for the final surface (catalog hash only; all 1,460 phase hashes
and the initial-state hash are unchanged). One full `bun run check`
confirmation run remains outstanding (see I-01).

This document keeps only work that improves farm simulation, farm-life
fidelity, or the benchmark’s ability to measure AI intelligence and validity.
The end-of-chunk notes were audited; stale items, project-admin chores and
changes with no behavioural value were dropped or deferred.

## 1. What the A–H wave already closed

The wave implemented the bulk of the previous register: core proof/property
harnesses, sourced calibration scaffolding, agronomy/environment depth, M7
acceptance paths, livestock/dairy/events/apiary depth, agent-runtime breadth,
difficulty/observability/perturbation/delegation, NPC competitors, options,
negotiation, ecosystem markets, supply shocks, provider contracts, season
manifests/reports, human-baseline capture and validity evidence modules.

Do not re-propose those mechanics. The remaining work below is the audit of what
the A–H notes still report as unwired, unproven or calibration-only.

## 2. Worthwhile remaining work

### Integration and closeout (I)

| ID | Status | Work |
|---|---|---|
| I-01 | Done* | Merge the remaining A–H branches and run the full `bun run check`; resolve only cross-chunk/integration failures. *Fast gates green; two integration failures found and fixed (climate-regime boundary crash, security-scanner synthetic secret). Final full-suite confirmation run outstanding. |
| I-02 | Done | Regenerate `docs:tools` and goldens once for the final 187-tool/catalog surface; update count/hash assertions. |
| I-03 | Done | Wire `calibration:report --evidence-out` into the V8 validity evidence path and verify the fail-closed gate. |
| I-04 | Done | Add the Plan 14 checklist audit (`checklist:check`) to the standard check if it is not already enforced. |
| I-05 | Done | Export the new provider/session/season/report/human-baseline/scoring APIs from `index.ts` and wire the `play`, `models`, `season` and human-baseline CLI entrypoints. |
| I-06 | Done | Reconcile this doc, `docs/implementation-holes.md`, `CHANGELOG.md` and the tool/catalog counts after integration. |

### A2 — Core, catalogs and scheduler follow-ups

| ID | Status | Work |
|---|---|---|
| A2-01 | Open | Wire preemption/fairness selectors into `runScheduler` dispatch; helpers are tested but not used by the live queue. |
| A2-02 | Open | Add lb/bu seed-count metadata and per-crop seed-population acceptance for crops whose rate unit is not count-based. |
| A2-03 | Open | Add an optional seed-varied opening scenario pack for generalization tests; keep the canonical `standard` opening fixed for comparability. |
| A2-04 | Open | Resolve the negative provisional margins for soybean, sorghum and dry bean caused by seed-price floors; decide floor vs cost model with calibration. |

### B2 — Calibration and economic evidence

| ID | Status | Work |
|---|---|---|
| B2-01 | Open | Review the four documented value deviations before mechanics/catalog changes; record accept/reject decisions. |
| B2-02 | Open | Run a second calibration pass after the new mechanics land: options, negotiation, ecosystem markets, supply shocks, genetics, climate, zones, competitors and event breadth. |
| B2-03 | Open | Populate source rows/bands for the new catalogs and remove or explicitly accept remaining low-confidence values. |
| B2-04 | Open | Keep the calibration report fail-closed and ensure V8 consumes its evidence rather than a hand-written file. |

### C2 — Agronomy and environment wiring

| ID | Status | Work |
|---|---|---|
| C2-01 | Open | Fire tile blowouts from storms into state and add the repair work order, ledger and notice path. |
| C2-02 | Open | Carry planter depth/target population in `plant_crop` effect data and add the replant action/response. |
| C2-03 | Open | Emit spray drift geometry as neighbour complaints from actual spray execution, not only helper calculations. |
| C2-04 | Open | Wire variety ordering into input purchasing and link strip-trial creation to the purchased variety. |
| C2-05 | Open | Make `fertilise_field` consume zone prescriptions instead of always applying a flat rate. |
| C2-06 | Open | Advance climate regimes in a tick/scenario owner so persistence/history update, not only consumption. |

### D2 — Finance, markets and land wiring

| ID | Status | Work |
|---|---|---|
| D2-01 | Open | Tick/scenario-wire supply shocks and revalidate them against active purchases/contracts. |
| D2-02 | Open | Add automatic expiry/settlement scheduling for options, negotiation offers and ecosystem-market lifecycles. |
| D2-03 | Open | Run the finance calibration pass with B2 for new auction/insurance/negotiation/option/ecosystem values. |

### E2 — Livestock, bees and events follow-ups

| ID | Status | Work |
|---|---|---|
| E2-01 | Open | Add optional herd state for condition score, feed/water quality, frozen water, premises/movement records and colostrum; add apiary grade/buyer standing and chain audit state if not derivable. |
| E2-02 | Open | Implement reportable-disease depopulation/standstill orders, movement paperwork, mineral inventory and colostrum decisions. |
| E2-03 | Open | Charge apiary extraction labour on harvest and persist buyer standing rather than deriving it each time. |
| E2-04 | Open | Calibrate event magnitudes, auction spreads, processor slot capacity, forage and genetics parameters. |

### F2 — Runtime, memory and observability

| ID | Status | Work |
|---|---|---|
| F2-01 | Open | Persist `observabilityLevel` and `perturbationProfile` in scenario/run provenance and expose them through CLI/config. |
| F2-02 | Open | Decide whether delegation must survive runs; if yes add persisted delegation records and registry tools, otherwise document the session-scoped limit. |
| F2-03 | Open | Publish memory section/scratchpad/archive limits and retention in the reference docs. |
| F2-04 | Open | Add direct-engine mode and observability pass-through to lifecycle drivers. |
| F2-05 | Open | Add canonical survivalist direct-vs-dispatcher parity beyond the existing scripted two-crop rotation. |

### G2 — Evaluation, validity and competition

| ID | Status | Work |
|---|---|---|
| G2-01 | Open | Wire `RunConfigState`/difficulty profiles into `createRun` and the event system directly instead of runner overlays. |
| G2-02 | Open | Register competitor-arena state in tick order, expose shared-market/elevator tools, and add run-mode/competitor catalogs through the loader/hash seam if NPCs affect live runs. |
| G2-03 | Open | Add the canonical crops-only/multi-field driver and connect it to the existing driver bands. |
| G2-04 | Open | Add exploit/dominance checks for options, NPC competition, delegation, difficulty and observability. |
| G2-05 | Open | Finish M13-09 automated archive/exploit/dominance/calibration evidence collection; M13-10 external review remains blocked. |

### H2 — Providers, seasons and human baseline

| ID | Status | Work |
|---|---|---|
| H2-01 | Open | Auto-write the season manifest from orchestration instead of exposing only `writeSeasonManifest`. |
| H2-02 | Open | Add CLI cohort-capture for human baselines and separate human reporting. |
| H2-03 | Open | Add live OpenRouter/Ollama integration tests when operator credentials/server are available; keep mock/scripted coverage now. |
| H2-04 | Open | Review/complete the new methodology, operator, release and security docs created by the H wave. |

## 3. Rejected or deferred proposals

| Proposal | Decision |
|---|---|
| Replace Blake2 with `Bun.CryptoHasher` in `core/rng.ts` | **Rejected.** No behavioural or benchmark benefit; would churn every hash/golden. Keep the current stable RNG stream. |
| `rulesets/standard.json` overlay now | **Deferred.** Add only when a concrete ruleset/config need appears; the current catalog overlay is sufficient. |
| Seed-varied opening state in the canonical standard | **Deferred/optional.** Keep the standard opening fixed for like-for-like model comparison; offer seed-varied openings only as a separate scenario pack. |
| File-size/reference-drift/tool-count failures from the notes | **Resolved in integration.** Three oversized seam files were split without behaviour change (`state/frontier-state.ts`, `state/invariants-livestock.ts`, `validity/calibration-coverage.ts`); file-size and reference-drift pass against 187 tools. |
| Static site, visual replay, narrative UI, catalog-contribution/admin docs | **Out of scope.** Already removed from the benchmark plan. |
| M10-10 pilot and M13-10 external review | **Blocked.** Require operator authorization/external reviewer, not parallel code. |
| Sub-daily ticks, cell-grid, full route model, vectorised sweeps, procedural content, regional configs | **Deferred scale expansions.** Revisit after calibration and publication. |

## 4. Additional considerations

- Run calibration in **two passes**: B2 baseline before mechanics move, then a
  final pass after C2/D2/E2 land. Otherwise the bands chase moving values.
- Keep the canonical `standard` run identical across models. Difficulty,
  observability and perturbation must be explicit run config and must never
  silently change the default.
- New catalogs must carry provenance and source-register rows from day one;
  otherwise the wave creates new low-confidence debt.
- Add cross-chunk regression tests for interactions: difficulty × observability,
  options × supply shocks, NPC competition × elevator slots, delegation × tool
  secrecy, zones × prescriptions.
- Run generated-artifact work (`docs:tools`, goldens, count/hash assertions)
  **once** in integration, not in every parallel chunk.
- Keep integration serial. Do not run it while feature chunks are still writing;
  it will fight them in seam files and generated artifacts.
- Review the new public APIs and CLI surface before publication; otherwise the
  benchmark can implement a feature that models cannot reach.

## 5. Parallel chunks and execution order

| Chunk | Scope | Owned paths |
|---|---|---|
| **Foundation/seams** | Remaining state fields, run-config/catalog seams, tool registry placeholders, RNG streams | `state/types.ts`, invariants, `systems.ts`, `tick.ts`, `tools/registry.ts`, `catalog/schemas.ts`, `loader.ts`, `core/rng.ts`, `runner/results.ts` |
| **A2** | Core/scheduler follow-ups | `core/`, `catalog/` (non-calibration), `engine/state/`, `scheduler/`, `ledger.ts`, `effects.ts` |
| **B2** | Calibration/economic evidence (two-pass) | `catalog/data/realism/`, `source-register.ts`, `provisional.ts`, `validity/calibration.ts`, `scripts/calibration-report.ts`, matrix evidence |
| **C2** | Agronomy/environment wiring | `agronomy.ts`, `crop-operations.ts`, `soil.ts`, `weather.ts`, `pests.ts`, `yield.ts`, `timing-curves.ts`, `tile-drainage.ts`, `crop-quality.ts`, field-work tools, crop/variety/water catalogs |
| **D2** | Finance/markets/land wiring | finance/market/lease/program/tax/lender/coop/compliance engines and tools |
| **E2** | Livestock/bees/events follow-ups | livestock/dairy/bees/events/care/welfare/community engines and tools/catalogs |
| **F2** | Runtime/memory/observability | `observe.ts`, `memory.ts`, `runner/` (non-results), `persistence/`, provider session, observe/memory tools |
| **G2** | Evaluation/validity/competition | `scoring.ts`, `runner/results.ts`, drivers, scenarios, personas, `validity/` (non-calibration), validity scripts |
| **H2** | Providers/seasons/human baseline | `providers/`, `season/`, `runner/play.ts`, CLI, methodology/operator/release/security docs |

### Recommended order

1. **Wave 0 — Foundation/seams (serial, short).** Add the remaining optional
   state/run-config/catalog/tool seams. This is the only strictly serial phase.
2. **Wave 1 — parallel:** A2, B2 pass 1, C2, D2, E2. These are mostly
   independent; B2 records baseline calibration and flags value deviations.
3. **Wave 2 — parallel after Wave 1:** F2, G2, H2 and B2 pass 2. G2 depends on
   the mechanics landing; H2 depends on F2/G2 contracts; B2 final values depend
   on C2/D2/E2.
4. **Wave 3 — integration (serial).** Merge in order Foundation → A2 → B2 →
   C2 → D2 → E2 → F2 → G2 → H2, then run full gates, regenerate docs/goldens,
   wire V8 evidence, add checklist check, update counts and publish status.
5. **Final external gates:** M10-10 pilot and M13-10 review remain blocked until
   the operator/reviewer authorizes them.

Do **not** run integration concurrently with Wave 1 or Wave 2. Do not run
`docs:tools` or `golden:update` inside feature chunks; only the integration owner
should regenerate shared artifacts.

## 6. Definition of done

- Full `bun run check` green after integration (fast gates green; final
  full-suite confirmation outstanding — see I-01).
- 192-tool reference set (39 domain files) and goldens regenerated; count/hash
  assertions updated (catalog hash `21a3cfa3…`; all 1,460 no-op phase hashes
  and the initial-state hash unchanged).
- Calibration report fail-closed and consumed by V8 evidence (re-verified for
  the 192-tool surface: 57 metrics in band; V8 fails closed without evidence).
- No new low-confidence catalog value without source/provenance.
- Difficulty/observability/perturbation/difficulty defaults preserve the
  canonical standard run.
- Every new tool/API is reachable from the CLI or public export where intended.
- This document and `CHANGELOG.md` updated with completed IDs and remaining
  blockers.

## 7. Possible-actions wave integration (2026-11-10)

Merged in dependency order (A/B soil-planting-nutrient foundation first, then
C crop-protection/harvest, D machinery/labour, E livestock/bees, F
irrigation/winter/frost as they landed). Conflicts were resolved only in seam
files (`tools/registry.ts` ordering, `state/types.ts`,
`state/invariants-livestock.ts`, `state/foundation-seams.ts`, `systems.ts`,
generated references, goldens, `plans/03-agent-protocol.md` count); no new
mechanics were added during integration.

### Completed

| Chunk | Completed contract items (see `possible_actions/*_missing_*.md`) |
|---|---|
| A (01/02) | Soil-class ceilings price C-soil below A+; `plow_required_next` penalises the next crop until a plough pass; `stoneLoad` 0–3 with picker reduction, harvester damage and bruise dockage; mulch/roll legs (+2.5% each, +5% cap, single-use); lime spreader-capability and incorporation gates; named seed lots at order time; saved-trait licence enforcement; plate/meter and tender-cleanout checks; frost-gate override for tender crops. |
| B (03) | Split-N stage acceptance (two genuine stages beat all-upfront); soybean/cover/residue N credits and corn-on-corn uplift in the MRTN path; N→protein malting chain; spreader uniformity and expired-stock gates; manure condition-flagged efficacy with fines. |
| C (04/06) | Sub-label dosing raises resistance and forces retreatment; sprayer-setup inputs wired to efficacy; REI dispatch blocking with override consequences; header/implement compatibility matrix at activation (`IMPLEMENT_INCOMPATIBLE`); combine settings drive rotor loss and cracked-grain dockage; malting settlement with feed fallback and missing-spec rejection; forage maturity sets feed value. |
| D (09/10) | `configure_machine`, `assign_task`, `pay_bonus`, `verify_field`, `cancel_contractor_booking` (registry 187 → 192); calibration debits bite (seeding error, applied rate, overlap, fuel); repair as scheduled downtime (`readyTick`, dealer queue + parts lead time); yard-tank fuel logistics with winter-grade/cold-start; auction settlement nets 3% commission + transport; CDL/exemption gates; contractor spec terms with 25% cancel penalty; instruction audit linkage. |
| E (07/08/11) | Multi-input rations orderable (the "forgot soy" trap bites); trough/flow water sizing with freeze discipline; brooder/creep thermal parameters; arrival standstill on bought stock and quarantine movement gating; seeded AI conception with detection aids (no longer always succeeds); egg/milk/meat withdrawals block sales; apiary extraction labour and grade/standing follow-ups. |
| F (05) | Water-haul/freeze/trough-hygiene mechanics; frost-gate overrides with at-risk stands; irrigation energy and water-rights depth. |

### Remaining blockers

- The per-topic contracts in `possible_actions/01/02/03/04/06/07/09/10_missing_*.md`
  list the still-open verify/close steps (soil-class table home + calibration,
  lime legacy path, bonus-leg and compaction end-to-end tests, seed-lot order
  plumbing, fruit-set coupling, mixing-pad spills, setback/incorporation
  timing, drift-geometry complaints, variety/strip-trial linkage, zone
  prescriptions, parts inventory, runScheduler reserve parity, verification
  observations, reliability levers). Those files are the live registers for
  this wave; do not re-propose already-closed mechanics.
- One integration failure found and fixed in this merge: the chunk-B
  establishment-bonus property admitted `NaN` priors (`fc.double` without
  `noNaN`); fixed test-only per repo convention, no engine change.
- External gates unchanged: M10-10 pilot and M13-10 review remain blocked;
  calibration values remain provisional pending the M9-09 external review.

### Comparability notes

- Tool surface 187 → 192 (`assign_task`, `pay_bonus`, `verify_field`,
  `configure_machine`, `cancel_contractor_booking`); 39 domain files.
- Catalog hash `14456260…` → `21a3cfa3…` (equipment, soybean, grading data).
- No-op goldens: catalog hash only; initial-state hash and all 1,460 phase
  hashes byte-identical (no determinism change on the untouched path).
- Managed-run states/settlements change where the new mechanics bite
  (soil-ceiling yields, auction net proceeds, repair downtime, frost overrides,
  standstill blocks, dockage/commission ledger lines).
