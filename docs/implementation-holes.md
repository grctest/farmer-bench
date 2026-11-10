> **Superseded for the post-A–H wave by [implementation-holes-next.md](implementation-holes-next.md).**
>
> **2026-11-10 integration note:** the post-A–H closeout (I-01..I-06) is
> recorded in `implementation-holes-next.md` and `CHANGELOG.md` (Unreleased):
> 187 tools across 39 domain files, catalog hash `14456260…`, regenerated
> no-op goldens, `checklist:check` in the standard check, V8 evidence wired to
> `calibration:report --evidence-out`, and the new provider/session/season/
> report/human-baseline/scoring APIs exported with `play`/`models`/`season`/
> `human-baseline` CLI entrypoints. This file is retained as the historical
> register only.

# Implementation Holes — Remaining Work

**Date:** 2026-11-09
**Status:** single consolidated remaining-work register. This replaces the
Round 1–5 implementation-holes documents and the `todo/` area reports.
Completed mechanics and verified acceptance were removed; the historical
evidence remains in `plans/18-programming-todo-plan.md` and git history.

**Baseline:** the Round-5 wiring-and-chains wave is integrated. `bun run check`
passes with 760 tests across 140 files, 12,558 expect calls, 159 tool schemas
across 26 generated reference files, and catalog hash `9effa816…`.

**How to read:** every row below is still open. `Partial` means the mechanic or
evidence exists but at least one acceptance condition is missing, unproven or
provisional. `Missing` means no relevant implementation/acceptance was found.
`Blocked` depends on an external reviewer, unauthorized pilot or similarly
non-code gate.

**Scope filter:** this register keeps work that materially improves farm
simulation, farm-life fidelity, or the benchmark's ability to measure AI
intelligence and validity. Pure project-admin, documentation-site, and optional
UI work was removed.

## Priority map

1. **Release blockers (P0):** M13-10 external review, M9-09 / M2-14 / M2-20
   calibration and sourced-value replacement, M13-09 automated validity
   evidence, M8-11 realities evidence, M10-10 pilot.
2. **Correctness and integration (P1):** M1–M4 property/round-trip/table
   acceptance; M6 secrecy/transcript/activation breadth; M7 end-to-end
   accounting, insurance, leases and claims; M8 apiary economy, advanced
   husbandry, event breadth and chain CI.
3. **Depth and evaluation (P2):** M5 per-crop/calibration depth; M9 drivers,
   calibration bands, exploits and reports; M10–M13 provider orchestration and
   season acceptance; plus the plans-derived benchmark-intelligence additions
   (B-01–B-14).

## Release, calibration and evidence blockers

- **M13-10 (Blocked):** external domain review is not recorded; no reviewer,
  scope or findings.
- **M9-09:** no USDA calibration pass, published ±15% bands or sign-off ADRs.
- **M2-14 / M2-20:** sourced-value replacement and populated source-register
  rows (URLs, dates, retrieval, aggregate checks) are still open.
- **M8-11:** 147 of 211 realities are linked; 47 active rows remain unmapped and
  external crop/livestock/finance/machinery review is open.
- **M13-09:** V1–V9 evaluators exist, but automated archive/exploit/dominance/
  calibration evidence collection is absent.
- **M10-10 (Blocked):** the multi-model pilot is explicitly unauthorized.

## Core, catalogs, state and scheduler (M1–M4)

Foundation work is largely present; remaining work is catalog proof, per-model serialization and property harnesses.

| ID | Status | Remaining acceptance gap |
|---|---|---|
| M1-04 | Partial | The implementation uses BLAKE2 from `@noble/hashes`, rather than the `Bun.CryptoHasher` contemplated in the surrounding plan; statistical calibration and several stochastic domains remain open. |
| M2-01 | Partial | Canola-window resolution, yield ceilings, price bands, stress coefficients, and provenance acceptance remain deferred. |
| M2-02 | Partial | Full commodity-by-livestock reference coverage and index-dynamics behavior are unproven. |
| M2-05 | Partial | Ration and monotonic production-curve acceptance tests remain. |
| M2-12 | Partial | Full cross-reference matrix coverage and the standard-ruleset overlay remain unproven. |
| M2-13 | Partial | Required margin and break-even checks are explicitly not computed. |
| M2-14 | Partial | The actual estimate replacement (sourced values) remains an open inventory task. |
| M2-15 | Partial | Catalog-level acceptance is absent despite substantial downstream use. |
| M2-19 | Partial | Stand-establishment, °C-day convention enforcement, and 15-crop behavior are unproven. |
| M2-20 | Partial | Populated per-constant rows with URLs/dates, retrieval evidence, and aggregate acceptance checks remain open. |
| M3-01 | Partial | The envelope helpers exist but per-model adoption and the round-trip suite remain open. |
| M3-02 | Partial | Reference discipline is assumed rather than enforced by tests. |
| M3-04 | Partial | Seasonal-boundary property suite remains absent. |
| M3-05 | Partial | Current tests assert identical behavior, not controlled variation across seeds. |
| M4-01 | Partial | The required fuzz harness is absent. |
| M4-02 | Partial | No posting-stream property test and no period-close/cash-flow/balance-sheet reconciliation tests were found. |
| M4-03 | Partial | Tests do not compare against Plan 01/09 tables. |
| M4-05 | Partial | Full table coverage and trafficability integration are unproven. |
| M4-06 | Partial | Deadline/preemption/fairness acceptance tests and nightly engine wiring remain absent. |

## Agronomy, weather and crops (M5)

Conserved quantities and the main stress/gate mechanics exist. Remaining work is calibration, pest/disease depth, rotation/tile/timing edge cases and residual specialty detail.

| ID | Status | Remaining acceptance gap |
|---|---|---|
| M5-01 | Partial | Extreme events, precipitation-probability calibration, regional-mean conservation and broader climatology remain open. |
| M5-02 | Partial | Full published-uncertainty calibration and tolerance proof remain open. |
| M5-03 | Partial | Mean-conservation proof and hail/frost patchiness are absent. |
| M5-04 | Partial | Hydraulic effects, compaction dynamics, calibrated infiltration/ET/temperature and broader calibration remain provisional. |
| M5-05 | Partial | Source URLs, multiplier/raster/texture assumptions, split-profile Darcy flow, $\mathrm{Ca/Mg/Na/CEC}$, polygons/kriging, organic-matter/legume credits, MMP enforcement and alfalfa fixation all remain open or provisional. |
| M5-06 | Partial | Maturity scale is unresolved and golden curves are absent. |
| M5-07 | Partial | Per-crop economics integration, calibration and golden crop curves remain; named varieties now modulate GDD, yield, germination and water/pest sensitivity. |
| M5-08 | Partial | Per-crop drivers, scouting noise, full economic thresholds, seed-bank dynamics and treatment economics remain; over-rate damage is wired. |
| M5-09 | Partial | Planting depth, calibrated erosion/seedbank/carryover magnitudes, no-till vs tillage distinction and seedbed emergence remain; forage/hay and P/K burn are now wired. |
| M5-10 | Partial | The weather generator still emits no humidity series, profiles are explicitly unverified, and capacity operations remain open. |
| M5-12 | Partial | Rotation disease/yield effects and the required metamorphic tests are absent. |
| M5-13 | Partial | This is not a strictly crops-only or canonical `survivalist` driver; multi-field/crop calendars, broader sales and whole-farm acceptance remain open. |
| M5-14 | Partial | Tile blowout, waterway tick effects and the drained-versus-undrained metamorphic test are absent. |
| M5-15 | Partial | Trait ratings, seed treatments, ordering and availability are absent, and the tradeoff has no acceptance test. |
| M5-16 | Partial | Per-crop drivers, scouting noise, thresholds, seed banks, treatment economics and bee hazards are absent. |
| M5-17 | Partial | Calibrated fine magnitudes and full spatial drift geometry remain; the full label checker, plant-back and severity/history escalation are wired. |
| M5-18 | Partial | Published-slope tolerance proof, calibration and agronomy wiring are absent. |
| M5-19 | Partial | Bands use two rotations only; calibration, price ratios, fees and deadlines remain open or unconfigured. |
| M5-20 | Partial | Core specialty/root-crop quality is wired; calibration, malting/protein rules and disease-interval inoculum remain. |

## Tools, runner, persistence and CLI (M6)

Execution plumbing, schema export and reference drift are solid. Remaining work is test-matrix breadth, secrecy, prompts/transcripts and activation parity.

| ID | Status | Remaining acceptance gap |
|---|---|---|
| M6-02 | Partial | Single-seed leak coverage only; no complete agent-only proof; pagination and history no-loss behavior are unproven. |
| M6-03 | Partial | Only sampled paths and errors are covered; there is no systematic per-tool/per-error matrix for tillage, planting, spraying, fertilizing, harvest, hauling, cancellation or reorder. |
| M6-05 | Partial | Current-day interaction transcript, full day-result outcome coverage and date-resolved briefings remain open. |
| M6-06 | Partial | Exact section/entry limits, complete archival policy, no-omission pagination and end-to-end provider-failure observability remain provisional. |
| M6-07 | Partial | No identical-state/schema determinism test and no explicit enterprise-activation test. |
| M6-09 | Partial | Prompt-assembly boundary inspection stays open until the provider prompt contract exists (see M10-05). |
| M6-11 | Partial | No multi-seed fuzzing and no future-state/RNG/schedule leakage proof. |
| M6-12 | Partial | Tested driver is a single-field two-crop rotation plus layers, not the canonical crops-only or survivalist driver; multi-field/crop and whole-farm behavior remain open. |
| M6-13 | Partial | Bait coverage per 20 §2 item, score-neutrality proof and full trap semantics remain incomplete. |
| M6-14 | Partial | Disclosure exists but activation behavior is untested. |

## Finance, labour, markets and land (M7)

Arithmetic helpers are largely present. Remaining work is end-to-end acceptance for scheduling/documents, ledger posting, calibration, counterparties, crop-share/termination and crop-year boundaries.

| ID | Status | Remaining acceptance gap |
|---|---|---|
| M7-01 | Partial | No calibrated failure-rate or blocked-task-reason test |
| M7-02 | Partial | No scarcity-driven booking failure acceptance test, no resale-curve test |
| M7-03 | Partial | No overtime-refusal or binding-preservation test; injury/overtime/time-off/housing are now wired but need end-to-end acceptance |
| M7-04 | Partial | No injury halts both field work and off-farm wages; no owner/household integration test |
| M7-05 | Partial | Provisional curves/volatility; no arbitrage, macro-index, input-correlation or regional-basis test |
| M7-06 | Partial | No barley-malting, potato or beet-coop tests; no dockage table beyond grade/mycotoxin settlement |
| M7-07 | Partial | Loss rates uncalibrated; no pause-the-combine queue test; cellars, bags and piles incomplete |
| M7-08 | Partial | No stock-out event or calibrated scarcity behavior; reputation terms are wired but not calibrated |
| M7-09 | Partial | Covenants, fixed-cost reconciliation and claims deadline/lag integration remain; grant receivables now settle through the Night pass |
| M7-10 | Partial | Filing-deadline reputation integration and audit-queue wiring remain |
| M7-11 | Partial | No full trigger fixture suite or forced-liquidation order/final-NAV suite |
| M7-12 | Partial | No ~40-tool happy/queued/rejected matrix; the committed docs-drift gate now passes |
| M7-13 | Partial | No observable-only leak test or full filing coverage; paid advice is now wired through the info-economy tools |
| M7-14 | Partial | No date-fired scenario suite; APH/projected price/units/subsidies remain unproven; no appeal or clawback path |
| M7-15 | Partial | Fixed/flex/share types, installments, sale/termination, improvements, and exact grain-plus-input settlement remain incomplete |
| M7-16 | Partial | No deferral-across-Dec-31 or depreciation/expensing/year-end integration test |
| M7-17 | Partial | No enrollment-loss, NAV-receivable, eligibility or tool/ledger integration tests |
| M7-18 | Partial | No `grading.json` example test, queue-pause behavior, deferred/HTA/minimum-price settlements or toxin handling |
| M7-19 | Partial | Aeration/EMC/cables/insect/mycotoxin remain provisional or index-only; no neglect-to-grade-loss or LP/throughput integration |
| M7-20 | Partial | No safety-data rate match, WPS/fuel/inspection coverage or tool/incident wiring |
| M7-21 | Partial | No idle-machine or `calibrate_equipment` integration test |
| M7-22 | Partial | No 200-seed debt-conversion/dominance test, upkeep tool test or debt-to-event conversion |
| M7-23 | Partial | No per-programme pass/fail/trap suite, allocation coverage or interaction-rules tests |
| M7-24 | Partial | Thresholds provisional; no Night interest, overdraft, or government-document integration |
| M7-25 | Partial | No income-type ledger enforcement, offers, hiring lag or licence/prerequisite coverage |
| M7-26 | Partial | No combined field-plus-wage halt scenario or draw/health/calendar persistence test |
| M7-27 | Partial | No end-to-end breach path, pledged-sale block, clean-record rollover proof, or automatic covenant enforcement on new borrowing |
| M7-28 | Partial | Filing/billing and payout lag remain unwired; broader renewal/counterparty/workers-comp/pollution coverage missing |
| M7-29 | Partial | No contract-document settlement, SKU licensing, cleanout log or delivery-slot integration |
| M7-30 | Partial | Owner wellbeing now advances from real hours and blocks critical operators; work-order slip coupling, sustained-overload scenarios and band calibration remain |
| M7-31 | Partial | Late-wage-specific quit, speed and crew-availability tests remain |
| M7-32 | Partial | Advisor wiring is live; truth-rate statistics, knowledge-base records and catalog rows remain |
| M7-33 | Partial | No persistent waste state, tick/inspection enforcement or rider/inspection integration |
| M7-34 | Partial | Join/patronage ledger posting is live; tax/entity/retirement treatment, co-op failure wiring and audit-queue coverage remain |
| M7-35 | Partial | No three-field rain-band scenario, binding proof or wiring acceptance tests |
| M7-36 | Partial | No calibrated pool, service validation, breakdown event or briefing publication |
| M7-37 | Partial | No deterministic 1,000-acre spoil/survive scenario or full clock/capacity/intake/event wiring |
| M7-38 | Partial | No zero-trafficability test, filed/unfiled clawback test or audit-window coverage |
| M7-39 | Partial | No cross-year preservation through tick/tools and no insurance/hedge sweep test |
| M7-40 | Partial | No spray-label violation tool test, standing integration or delivery simulation match |
| M7-41 | Partial | Counterparty-lien integration and delivery-lag inventory behavior remain |
| M7-42 | Partial | No three-day tick scenario, dispatch-time revalidation or nightly pass wiring |

## Livestock, bees, events and chains (M8)

Production, health, housing, dairy, pasture/forage, disease and transport pricing are wired. Remaining work is apiary economy, advanced husbandry/ration depth, event breadth, chain CI and calibration.

| ID | Status | Remaining acceptance gap |
|---|---|---|
| M8-01 | Partial | Reserve-quality/freezing effects on animals, qualified/calibrated condition drift, equipment/time or setback behavior; mortality helper remains a stub. |
| M8-02 | Partial | No breeding/calving acceptance tests, species curves or reproduction-transition integration beyond the herd loop; growth uses provisional FCR by species with no age-class structure. |
| M8-03 | Partial | Withdrawal/sale acceptance tests still need to cover the live disease/quarantine path; vaccination records and biosecurity are now implemented, but advanced failure modes remain. |
| M8-04 | Partial | Grazing/forage economics still need calibration; pasture tick, hay/silage handling, welfare-linked sale pricing and transport/slaughter pricing are now wired. |
| M8-05 | Partial | Auction sale-path acceptance tests and full processor delivery-slot/queue behavior remain; transport-welfare pricing is now wired. |
| M8-06 | Partial | Grades, labor, dry storage, repositioning, calibrated forage, buyer standing, geography and lifecycle coverage remain open. |
| M8-07 | Partial | Stock-out-specific and broader market/weather-extreme catalog coverage, ledger rows and full staging integration remain; event magnitudes are uncalibrated, and the neighbour complaint events are covered mainly through `stream-a-people-animals`. |
| M8-08 | Partial | No `get_events_summary`, no `manage_water` fill/thaw/test/treat/repair paths, and no docs-drift coverage were found. |
| M8-09 | Partial | The Plan 14 checklist parser and CI completeness test are absent; the registry is ready for them to consume. |
| M8-10 | Partial | Calibration, trend tracking, disease effects, event wiring, biosecurity and ID records are absent; cold/heat is the only wired stress channel. |
| M8-11 | Partial | Active-row coverage remains incomplete; separate external crop, livestock, finance and machinery review is open. |
| M8-12 | Partial | The `chains.json` data file, chain orchestration into the tick, and the CI chain-walking test are absent; the ledger claim is now half-supported. |

## Scoring, results, drivers and validity (M9)

Deterministic results and ranking work; the canonical drivers are registered. Remaining work is published bands, calibration, performance/exploit coverage and report/timeline acceptance.

| ID | Status | Remaining acceptance gap |
|---|---|---|
| M9-01 | Partial | Calibration and archival export remain open; marks are provisional |
| M9-02 | Partial | No component reconciliation or calibration property |
| M9-03 | Partial | Season orchestration and per-model cost/token reports missing |
| M9-04 | Partial | No state-diff viewer or full transcript replay |
| M9-05 | Partial | Published calibration bands and a 200-seed driver evaluation remain; the driver set is now registered |
| M9-06 | Partial | No nightly CI schedule or artifact |
| M9-07 | Partial | No nightly/CI schedule or enumerated-coverage gate |
| M9-08 | Partial | Bands remain provisional; no exploit search over samples |
| M9-09 | Partial | No USDA calibration pass, published bands or sign-off ADRs |
| M9-10 | Partial | No CI enforcement, measurements or fixes |
| M9-12 | Partial | No CLI surfacing and no release-gate wiring |
| M9-13 | Partial | No per-bot acceptance assertions or margin enforcement in CI |
| M9-14 | Partial | No report integration or planted-exploit coverage |
| M9-15 | Partial | No ledger/settlement wiring or unbeaten-holding proof |
| M9-16 | Partial | No payload stripping, orchestration or disclosure enforcement |
| M9-17 | Partial | No 200-seed bands or rule-immutability gate |
| M9-18 | Partial | No transcript/timeline acceptance tests or archive/report integration |
| M9-19 | Partial | No linkage, non-scoring or report integration proof |
| M9-20 | Partial | No regeneration test or transcript/archive-link integration |

## Providers, docs, UI, release and seasons (M10–M13)

Run/bundle/validity plumbing exists. Remaining work is the live provider/orchestration loop, pilot, release automation, documentation, UI artifacts and season acceptance.

| ID | Status | Remaining acceptance gap |
|---|---|---|
| M10-01 | Partial | No provider-backed adapter reuse or evaluation-contract proof |
| M10-02 | Partial | No live contract, latency-distribution or tool-round-trip tests |
| M10-03 | Partial | No server, context-window or integration behavior |
| M10-04 | Partial | No orchestrated full-day provider fixture or evaluation-contract proof |
| M10-05 | Partial | No full prompt-assembly contract tests or window-discovery proof |
| M10-06 | Partial | No durable telemetry, reconciliation or stop-point scoring proof |
| M10-07 | Partial | No run-manifest persistence, leaderboard-path medians or retry-rule docs |
| M10-08 | Partial | No leaderboard-path cost integration |
| M10-09 | Partial | No compatibility, tool-schema or context checks; no failure/redaction wiring |
| M10-10 | Blocked | Entire pilot and confirmation workflow absent; pilot is explicitly unauthorized |
| M11-03 | Partial | No external document |
| M11-04 | Partial | No audit report, threat model, dependency review or pinning tests |
| M11-05 | Partial | No workflow, install/build/smoke chain or dry-run evidence |
| M12-01 | Partial | No play entrypoint, mode or human-day path |
| M13-01 | Partial | No verification, disclosure or private-archive enforcement |
| M13-02 | Partial | No forced-liquidation or interrupted-run scoring integration |
| M13-03 | Partial | No commitment/hash metadata or rebuild test |
| M13-04 | Partial | No bundle-command test or saved-score report reproduction |
| M13-05 | Partial | No run creation/operator/report integration |
| M13-06 | Partial | No evidence retention, discovery or replacement-only-harness proof |
| M13-07 | Partial | No bundle comparison integration or adapter-detection thresholds |
| M13-08 | Partial | No enforcement test suite or secret-exposure gate in CI |
| M13-09 | Partial | No automated archive/exploit/dominance/calibration collection |
| M13-10 | Blocked | No reviewer, scope or findings |
| M13-11 | Partial | No issued errata, versioning policy doc or planted-bug recovery test |
| M13-12 | Partial | No population from runs, storage wiring or schema tests |

## Plans-derived additions (new benchmark-intelligence work)

These come from the plans folder (especially Plan 16 hard mode and Plan 23
validity) and are not yet represented by an implementation task. They were
checked against the current code and are not already implemented.

| ID | Status | Remaining gap |
|---|---|---|
| B-01 | Missing | Difficulty tiers with real config (standard/hard/stress) and paired stress scenario packs; current difficulty labels do not change physics. |
| B-02 | Missing | Partial-observability levels (noisy/delayed/missing records, ambiguous alerts) as run config with separate reporting. |
| B-03 | Missing | Prompt/interface perturbation suite: reworded prompts, renamed tools, reordered parameters and unit variants. |
| B-04 | Missing | Counterfactual replay: compare archived outcomes or run a labelled one-decision experiment without mutating official archives. |
| B-05 | Partial | Multi-round negotiation with seeded reservation prices and relationship effects across suppliers, buyers, landlords and labour; only lease rent renegotiation exists. |
| B-06 | Missing | Delegation/sub-agent orchestration: a manager agent issues natural-language tasks to worker-role agents with restricted tools and information. |
| B-07 | Missing | Options and structured marketing: puts/calls, calendar spreads, margin on short options and exercise/expiry rules. |
| B-08 | Missing | NPC competitor farms and a shared market/labour/contractor/elevator arena with relative NAV. |
| B-09 | Missing | Human baseline cohorts and curriculum/tutorial scenarios with auto-grading, reported separately from model rows. |
| B-10 | Partial | Multi-year climate regimes and compound disaster campaigns (drought/wet regimes, derecho + outage + road closure + price spike). |
| B-11 | Missing | Management zones and variable-rate seed/N/lime/P-K prescription maps with controller/calibration failure modes. |
| B-12 | Missing | Genetics and herd structure: sire/dam selection, EPDs, inbreeding, replacement rates and age-structured herds. |
| B-13 | Missing | Carbon, water-quality and ecosystem markets with measurement, verification, permanence rules and registry fees. |
| B-14 | Partial | Supply-chain and infrastructure shocks: fuel/fertiliser/parts rationing, grid/bridge/well/broadband outages and substitute products. |

**Deferred scale expansions (not planned now):** sub-daily ticks (HM-66),
cell-grid spatial simulation (HM-67), full route/traffic model (HM-68),
vectorised 1,000-seed sweeps (HM-69), procedural content generation (HM-70)
and alternate regional configs (HM-71). Revisit only after the core benchmark
is calibrated and publishable.

## Cross-cutting residuals

These are not separate task IDs; they are the practical gaps behind the rows
above and should be closed with the owning task:

- **Intent-versus-neglect audit:** wire the care ledger, warnings and mortality
  timing into an explicit neglect audit (M8-09/M8-10).
- **Manure storage pressure:** wire `manureStorageSafe` freeboard into a
  persistent storage level and spreading decision (M7-33).
- **Spatial weather:** calibrate hail swaths, frost pockets and full drift/buffer
  geometry; wind direction is wired, but spatial risk is still coarse
  (M5-03/M5-17).
- **Farm-management software/alerts:** the software/alerts layer and stale-data
  hazards remain thin (M6-02/M6-05).
- **Calibration provenance:** every remaining low-confidence value needs a
  source, unit, band, test and reviewer before publication (M2-14/M2-20/M9-09/M13-10).

## Suggested sequence

1. Close the P0 evidence/calibration blockers and make `calibration:report
   --strict` the release gate.
2. Finish M1–M4 property/round-trip/table acceptance so later work rides on a
   proven core.
3. Land M7 insurance/lease/claim end-to-end paths and M8 apiary/husbandry depth.
4. Finish M9 driver/calibration/exploit/report acceptance.
5. Complete M10–M13 provider, release, documentation, UI and season acceptance.


## Parallel execution plan

The remaining work is split into one short foundation pass, eight independent
programming chunks, and one serial integration pass. Start every worker from
the current working tree; do not create new mechanics outside the assigned
scope.

### Seam files (foundation owner only)

`engine/state/types.ts`, `engine/state/invariants*.ts`, `engine/systems.ts`,
`engine/tick.ts`, `tools/registry.ts`, `catalog/schemas.ts`, `catalog/loader.ts`,
`core/rng.ts`, `runner/results.ts`, generated tool references and goldens.

Streams must request seam changes rather than edit these files. The integration
owner is the only worker allowed to run `docs:tools` and `golden:update`.

### Wave 0 — foundation (short, one agent)

Add optional state fields and invariant stubs for the new work (difficulty/
observability config if needed, negotiation state, delegation records, options
positions, NPC competitors, human-baseline records, climate regimes, management
zones, genetics records, ecosystem-market records, supply-shock state); add
skeleton catalogs/loader wiring; register new tools and RNG streams in
`tools/registry.ts` and `core/rng.ts`/Plan 24 §2.3. Keep fields optional,
JSON-safe and bounded. Do not implement stream mechanics.

### Parallel chunks

| Chunk | Scope | Owned paths | Depends on |
|---|---|---|---|
| **A. Core proof** | M1-04, M2-01/02/05/12/13/19, M3-01/02/04/05, M4-01/02/03/05/06 | `core/`, `catalog/` (non-calibration), `engine/state/`, `engine/scheduler/`, `engine/ledger.ts`, `engine/effects.ts`, `scripts/catalog_lint.ts` | Foundation |
| **B. Calibration & evidence** | M2-14/15/20, M5-01/02/04/05/06/07/10/18/19, M8-11, M9-09, M13-09 | `catalog/data/realism/`, `catalog/source-register.ts`, `catalog/provisional.ts`, `validity/calibration.ts`, `scripts/calibration-report.ts`, matrix evidence | Foundation; coordinates value changes with A/C/E |
| **C. Agronomy & environment** | M5-03/08/09/12/13/14/15/16/17/20, B-10, B-11 | `engine/agronomy.ts`, `crop-operations.ts`, `soil.ts`, `weather.ts`, `pests.ts`, `yield.ts`, `timing-curves.ts`, `tile-drainage.ts`, `crop-quality.ts`, `tools/registry/field-work.ts`, crop/variety/water catalogs | Foundation |
| **D. Finance, labour, markets, land** | M7-01…M7-42, B-05, B-07, B-13, B-14 | `engine/finance*`, `markets*`, `marketing*`, `leases*`, `programs*`, `fsa.ts`, `tax*`, `lender*`, `coop*`, `labor*`, `compliance*`, tools for these domains | Foundation |
| **E. Livestock, bees, events, chains** | M8-01…M8-12, B-12 | `engine/livestock*`, `dairy*`, `bees*`, `events*`, `care*`, `welfare*`, `community*`, livestock/apiary/animal-care/event tools, animal/apiary/event catalogs | Foundation |
| **F. Agent runtime & observability** | M6-02/03/05/06/07/09/11/12/13/14, B-02, B-03, B-06 | `engine/observe.ts`, `memory.ts`, `runner/`, `persistence/`, `providers/session.ts`, observe/memory tool modules, agent-protocol tests | Foundation |
| **G. Scoring, drivers & validity** | M9-01…M9-20 (except M9-09), M13-01…M13-12 (except M13-09/10), B-01, B-04, B-08 | `engine/scoring.ts`, `runner/results.ts`, `runner/lifecycle-drivers.ts`, `runner/scenario-library.ts`, `runner/personas.ts`, `validity/` (non-calibration), `scripts/validity-gates.ts` | Foundation |
| **H. Providers, seasons, release & human baseline** | M10-01…M10-10, M11-03/04/05, M12-01, B-09 | `providers/`, `season/`, `runner/play.ts`, release/security scripts, docs needed for methodology/operator | Foundation |

### Integration / closeout (serial)

Merge in order: foundation → B → A → C → D → E → F → G → H. Resolve conflicts
only in the seam files. Run `bun run lint`, `file-size`, `types`, `arch`,
`orphans`, `catalog`, `realities:check`, then `docs:tools` and `golden:update`
only for intentional changes. Update count/hash assertions and run the full
`bun run check`. Update this doc's status and the changelog. Do not add new
mechanics during integration.

## Removed sources

The following documents were consolidated into this file and should be treated
as historical inputs only:

- `docs/implementation-holes-2.md`, `-3.md`, `-4-alignments.md`, `-5.md`
- `todo/00-repository-core-foundation.md` through
  `todo/06-providers-models-releases-validity.md` and `todo/README.md`
