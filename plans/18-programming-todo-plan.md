# 18 — Programming Todo Plan

**Scope:** ordered, checkable work breakdown for building the FarmBench engine, local CLI evaluator, provider adapters and tooling, following [17-implementation-spec.md](17-implementation-spec.md). Design intent lives in docs 01–13; scenario/validation requirements in [14-lifecycle-roadmap.md](14-lifecycle-roadmap.md). Hard Mode items ([16](16-hard-mode-and-advanced-concepts.md)) are out of scope here except for the planned system data-model hooks (16 §13).

**Conventions**
- IDs: `M{milestone}-{nn}`. Size: S (≤0.5 day), M (1–2 days), L (3–5 days), XL (>1 week; split before starting).
- `Deps` lists prerequisite IDs. A task is done only when its **Acceptance** is demonstrated by a test, not by inspection.
- Every task includes its own unit tests and docstrings; they are not separate tasks unless noted.
- Each milestone ends with a **vertical slice gate**: something runnable end to end.
- Plan sections referenced as `04 §5` mean doc 04, section 5.

---

## Implementation Progress

Status is evidence-based: **complete** means the task's acceptance criteria pass; **partial** means code or tests cover only part of the task. A partial task does not satisfy its milestone gate.

| Date | Task | Status | Verified progress | Remaining acceptance |
|---|---|---|---|---|
| 2026-11-05 | M5-10 | Partial | Harvest moisture, drydown, grade, discount, and inventory inputs are validated. Drydown never increases moisture (including already-dry grain); a zero-yield lot remains valid. Property tests cover drydown and discount monotonicity. | Weather/crop-specific harvest moisture and grade realization, moisture shrink/drying mass conservation, and dryer/bin integration remain. |
| 2026-11-05 | M5-06 | Partial | GDD, maturity targets, planting coordinates, and tick clocks now reject invalid inputs. Daily quality validates category values and sensitivity weights; property tests cover warming/GDD monotonicity, stage monotonicity, and bounded quality. | Winter-wheat vernalisation, relevant photoperiod, crop-specific stage/golden curves, and typical-weather maturity across all 15 crops remain. |
| 2026-11-05 | M5-04 | Partial | Soil updates validate water inputs and report precipitation, infiltration, runoff, drainage, and actual ET. Property tests verify water conservation and that more rain never increases water stress; existing tests cover frozen and saturated trafficability. | Texture/organic-matter hydraulic effects, compaction, calibrated infiltration/ET/temperature, and broader trafficability calibration remain. |
| 2026-11-05 | M5-05 | Partial | Soil updates report nitrogen leaching explicitly; validated application, crop-uptake, and loss fluxes preserve non-negative N/P/K pools. Property tests verify mass balance for all three pools and monotonic nitrogen stress. | Crop demand/removal calibration, P/K loss and mineralization, pH/organic-matter dynamics, soil-test uncertainty, fertilizer economics/tool integration, and crop stress integration remain. |
| 2026-11-05 | M5-01, M5-02, M5-03 | Partial | Weather normals now follow the canonical March-to-February run calendar. Forecasts validate same-year horizons from 0–7 days and address deterministic errors by target day; tests check horizon-dependent error. Field-specific weather now drives each field's soil water, temperature, and GDD, with deterministic spatial tests; the 1,460-phase golden replay passes. | Monthly weather calibration, persistence/extreme-event validation, 10,000-sample forecast calibration and published uncertainty, and regional-mean conservation remain. |
| 2026-11-05 | M4-04 | Complete | Property tests cover progress bounds, distance consistency, pause/resume bindings, and resource release on completion, cancellation, and failure. Completion is idempotent and cannot overwrite a failed order. | None for M4-04; queue deadlines, preemption/fairness, and role/certification matching are tracked separately. |
| 2026-11-05 | M3-06 | Partial | RunStore now records inference request start/completion and, after close/reopen, reports an unfinished request alongside the last committed snapshot. | Process-kill durability, full ledger/event/task/memory persistence, and run stop-point scoring remain. |
| 2026-11-05 | M9-02 | Partial | Opening snapshots and score breakdowns now share one NAV calculation; the canonical $346,560 starting fixture is asserted, and machinery resale marks track wear/repair. | Published-data calibration, broader catalog-marked assets, persisted score records, and leaderboard ranking remain. |
| 2026-11-05 | M4-08 | Complete | Tests assert the complete standard tick-system registration order and run each registered system in isolation through `runTick`. | None. |
| 2026-11-04 | M3-09 | Complete | `restoreRun` validates state invariants and catalog identity; a test confirms deterministic continuation after restore. The golden no-op test reproduces all 1,460 phase hashes. | None. |
| 2026-11-04 | M4-08 | Partial | `runTick` supplies the clock window that just completed; canonical ordering remains tested. | Test the exact complete system order and per-system isolation flags. |
| 2026-11-04 | M5-04, M5-06 | Partial | Agronomy apportions day-level precipitation, ET0, and GDD across phase ticks; field trafficability uses frozen/saturated-soil limits independently of crop drought stress. Crop stands accrue crop-specific GDD and close a GDD-weighted daily quality ledger at Night. Focused tests cover daily weighting and both dry and saturated trafficability edges. | Phase weather slices, soil/metamorphic calibration, crop-specific vernalisation/photoperiod and stress curves, and golden phenology curves remain. |
| 2026-11-04 | M6-04 | Partial | Dispatcher `end_day` is tested to resolve four system ticks and return at next morning. | Reflection-round and round-budget acceptance remains. |
| 2026-11-04 | M3-06, M3-08 | Partial | SQLite statements are explicitly finalized; run-store and run-manager tests now pass on Windows, including WAL and writer-lock checks. | Crash recovery, incomplete request evidence, stop-point scoring, and broader durable-run acceptance remain. |
| 2026-11-04 | M4-04, M4-06 | Partial | Scheduler now deterministically dispatches eligible queued orders and resumes weather-paused work when trafficability, machine condition, and crew capacity allow; tests cover queue priority, capacity release, and zero-hour non-dispatch. | Full lifecycle property coverage, deadlines/preemption/reorder fairness, and role/certification matching remain. |
| 2026-11-04 | M4-04, M6-03 | Partial | Registered planting and harvest tools capture crop/seed parameters, bind resources when supplied, and apply seasonal crop effects only when their work orders complete. Scheduler activation/resumption is automatic when capacity and field conditions permit; capacity overflow queues work with bindings released. | Other operation effects, role/certification matching, and broader crops-only driver coverage remain. |
| 2026-11-04 | M5-06, M5-07, M5-09, M5-10, M6-03 | Partial | Seasonal crop stands now accrue catalog GDD, aggregate tick quality into one Night-closed daily record, and carry the yield integral to a deterministic harvest inventory lot through registered work orders. The initial yield path uses explicit neutral soil/seed/planting and harvest factors; water stress is the only connected quality driver. | Crop-specific sensitivity/calibration, nutrient/thermal/pest/physical/management stress, planting-date and establishment effects, harvest efficiency/spoilage/moisture/grade, operation input economics, perennial/forage chains, and annual public-tool driver acceptance remain. |
| 2026-11-04 | M5-13, M6-12 | Partial | A deterministic one-field early-corn calendar plants, grows, and harvests through public tools; it sells positive harvests at Evening and treats a zero-yield harvest as a valid weather outcome. The scheduler resumes weather-paused harvests. | Multi-field/crop calendars, sales logistics, and direct-engine versus dispatcher parity remain. |
| 2026-11-04 | M7-05, M7-06 | Partial | Evening crop spot sales use engine-controlled quotes; livestock product collection and sales now use the catalog's egg quote, transfer inventory through a balanced ledger, and reject caller-supplied prices. | Crop/product channel depth, quality discounts, delivery/haul constraints, contracts, seasonal product prices, and full market calibration remain. |
| 2026-11-04 | M9-11 | Partial | The 1,460-phase golden fixture was regenerated after the intentional agronomy correction, with the change recorded in `CHANGELOG.md`. | CI enforcement for flagged golden changes is not implemented. |
| 2026-11-04 | M0-09 | Partial | Added a pinned-Bun GitHub Actions workflow for frozen-lockfile install, `bun run check`, smoke, and CLI help; all corresponding local commands pass. | The workflow must pass in GitHub CI before this task is complete. |
| 2026-11-04 | M0-10 | Complete | Added contributor guidance and PR template; README links to contributor instructions, changelog, and ADR template. | None. |
| 2026-11-04 | M4-03, M4-04 | Partial | Capacity resources are validated as non-negative integers; phase scheduling respects configured concurrent crew/machine slots and queues overflow without retaining bindings. Regression tests cover priority, resource release, and no night work charges. | Capacity classes for truck-specific operations, queue auto-dispatch, and the complete work-order lifecycle property gate remain. |
| 2026-11-04 | M2-05, M8-01, M8-02, M8-08 | Partial | Animal tick now annualizes the provisional 5% mortality assumption instead of killing 5% nightly, posts consumed feed costs, and preserves feed reserve value in NAV. The catalog has traceable layer-ration and egg price anchors; `order_input` prepays and delivers eligible orders next morning, while `manage_livestock` collects eggs and `sell_product` uses catalog-controlled prices with balanced ledger postings. The annual public-tool driver feeds/waters the starting flock, replenishes feed, collects/sells eggs, and keeps zero-yield crop seasons valid. | Species-specific rations, product grades/cold-chain/spoilage, reproduction and disease, feed-index variation, broader enterprise coverage, and calibrated mortality remain. |
| 2026-11-04 | M2-06, M8-06, M8-08 | Partial | Apiary catalog now supplies estimated colony cost, condition, seasonal nectar flow, mite growth, and mortality; colonies have state, per-tick updates, NAV valuation, and a paid `manage_bees` establishment action. | Pollination-to-yield coupling, honey harvest/sale, feed/treatment actions, event responses, and runtime acceptance remain. No tests were run for this slice per current instruction. |
| 2026-11-04 | M2-10, M3-01, M4-08, M6-02, M7-01, M7-05, M8-07 | Partial | Systems now use the completed tick clock for finance, labor, machinery, markets, and scheduler timestamps. Catalog event probabilities and durations roll deterministically by year/phase; drought/frost affect agronomy, drought affects herd water demand, breakdowns disable machinery, and price spikes affect settlement. Events are recorded and exposed via `get_events`. Apiary colony value now adds to NAV. | Event probability/duration/compound calibration, pollination coupling, machine repair workflow, annual driver acceptance, and runtime verification remain. No tests were run for this slice per current instruction. |
| 2026-11-04 | M1-04, M7-01, M7-05, M8-07 | Partial | RNG v2 uses true 8-byte BLAKE2b; markets, machinery, and events address draws by year and stable entity ID. Weather retains the specified seed/day path. Golden vectors cover all public RNG distributions, and the no-op state golden is refreshed. | Full paired action-log replay and domain calibration remain; stochastic crop, livestock, dairy, apiary, labor, and contractor mechanics are still unimplemented. |
| 2026-11-04 | M7-09 | Partial | The canonical starting lease is now a recurring `LeaseAgreement`; the Night finance system posts its two rent installments and skips terminated leases. A full two-year dispatcher-driven test verifies timing, ledger totals, and annual recurrence. Equipment purchases can use the catalog-capped term-loan product with provisional 8% interest and a one-year balloon. | Broader obligation settlement, covenants, and lease notice/renewal behavior remain. |
| 2026-11-04 | M5-13, M6-12, M7-09, M8-08 | Partial | `runScriptedFarmYears` runs consecutive 365-day farm years through public tools, resetting annual crop-calendar flags while preserving the same farm state. A two-year acceptance verifies 2,920 ticks, two harvest lots, recurring $18,000 rent, continued flock care, and an operating-line draw; day-derived notice IDs now include the crop year to remain unique after rollover. | Multi-field/crop calendars, broader contract/lease and payment-distress behavior, and direct-engine versus dispatcher parity remain. |
| 2026-11-04 | M7-11, M9-01 | Partial | Night finance automatically draws available operating credit to cover cash deficits; after the line is exhausted, negative cash remains representable. It tracks 5 consecutive days below -$2,000 and 3 consecutive insolvent days. Matured term loans default immediately when cash plus drawable operating credit cannot cover the balance; unfundable lease/property-tax payments trigger the payment-failure cascade. Bankrupt runs stop advancing and reject write tools. | Published land-index valuation, conservative mark/collection-cost schedules, income-tax liability, and broader mandatory-payment coverage remain. |
| 2026-11-04 | M7-16 | Partial | Owned-land property tax accrues annually at the plan's provisional $37.50/acre rate and posts in two installments on Days 31 and 214. Tax expense and payable balances reconcile through the ledger; an unfundable installment can trigger payment-failure bankruptcy after credit exhaustion. | Structure assessments, productivity-value recalculation, income tax, estimated payments, depreciation, and tax-year settlement remain. |
| 2026-11-04 | M9-02 | Partial | `scoreFarmRun` reports opening and terminal NAV components, profit, profitability, and outcome; bankrupt outcomes use forced-liquidation NAV. NAV now values GDD-progressed annual crops and persistent four-year alfalfa stands separately from harvested inventory, using persisted low-confidence price/cost assumptions. | Published-data calibration, broader catalog-marked assets, persisted score records, and leaderboard ranking remain. |
| 2026-11-04 | M7-12, M9-06 | Partial | Deterministic economic-sanity tests reject unbacked ancillary income, caller-priced machinery purchases/resales, arbitrary repair costs, and free machinery leasing. Equipment purchases use catalog prices and balanced ledger entries; unsupported recurring lease terms fail explicitly. | Broader randomized exploit streams, tool-wide property fuzzing, and production machinery lease contracts remain. |

These entries track changes made during implementation; they do not claim the surrounding milestone is complete. Add a row when new task-level acceptance evidence is produced.

## Milestone Overview

| M | Name | Gate (runnable result) |
|---|---|---|
| M0 | Repository, tooling, CI, CLI skeleton | `bun run check` green in CI; `bun run farmbench --help` and deterministic smoke run work |
| M1 | Core primitives | Deterministic RNG, units, money, canonical hash with golden vectors |
| M2 | Catalogs and rulesets | All catalog files load, validate and hash; catalog lint report |
| M3 | State model, persistence, clock | Create run from seed; save/load phase snapshots; archive integrity verifies |
| M4 | Scheduler and effects | Work orders reserve and queue against capacity; ledger balanced |
| M5 | Weather and agronomy | Crops-only farm simulates 365 days with a scripted driver |
| M6 | Tools, observations, in-process runner | A scripted client plays a crops-only farm through registered tools |
| M7 | Machinery, labour, markets, finance | Full crop economics: buy, hire, sell, borrow, go bankrupt |
| M8 | Livestock, bees, events | Whole-farm scenario complete (all domains) |
| M9 | Scoring, run archives, drivers, balance | Run archives are complete/integrity-checked; declared economic calibration checks pass |
| M10 | CLI evaluator and provider adapters | OpenRouter and Ollama N×M evaluation runs work end to end |
| M11 | Documentation, release, hardening | Versioned CLI release manifest, docs site, security checks |
| M12 | Play UI and public results (optional for first release) | Human-playable UI; leaderboard JSON consumed by site |
| M13 | Benchmark validity and evaluation protocol | Season gates V1–V9 pass; reports reproduce from archived run records |

Milestones M5–M8 can overlap after M4 by assigning domains to separate contributors; the dependency lists are authoritative.

---

## M0 — Repository, Tooling, CI, CLI Skeleton

| ID | Task | Size | Deps | Acceptance |
|---|---|---|---|---|
| M0-01 | Create `package.json` (Bun scripts, `src/` layout, runtime/dev dependencies), pin Bun and TypeScript, commit `bun.lock` | S | — | `bun install --frozen-lockfile` works on a clean checkout |
| M0-02 | Create the TypeScript package skeleton per 17 §2 and configure the `farmbench` CLI entry point in `package.json` | S | M0-01 | `bun run farmbench --help` works; `bun run farmbench --version` prints the version |
| M0-03 | Configure Biome, strict `tsc --noEmit`, and import-boundary tests (17 §2) | M | M0-02 | `bun run lint`, `bun run types`, `bun run arch` pass; a forbidden import fails the check |
| M0-04 | Configure `bun:test` suites and `fast-check` property tests (`unit`, `property`, `metamorphic`, `golden`, `providers`, `runner`, `e2e`, `slow`) | S | M0-02 | `bun test` runs placeholder tests and coverage |
| M0-05 | Add Bun scripts for `check`, `lint`, `types`, `arch`, `test`, `golden`, `docs`, and `run-smoke` | S | M0-03, M0-04 | Same scripts are used locally and in CI |
| M0-06 | `settings.ts` with validated `FARMBENCH_*` environment variables (17 §9.3) | S | M0-02 | Unit tests cover defaults and invalid values |
| M0-07 | CLI skeleton (`farmbench --help`, `--version`, settings and structured logging) | M | M0-06 | `bun run farmbench --help` and `--version` exit cleanly and emit no secrets |
| M0-08 | Local run-data directory setup, locking and safe path handling | M | M0-07 | Smoke test creates and reopens a temporary run without clobbering another |
| M0-09 | GitHub Actions `ci.yml`: install pinned Bun, frozen-lockfile install, lint, types, arch, unit, CLI smoke | M | M0-05, M0-08 | PR check green; failing lint blocks merge |
| M0-10 | Add `CHANGELOG.md`, `CONTRIBUTING.md` (commands, style, ADR process), `docs/adr/0000-template.md`, PR template | S | M0-01 | Files present and referenced from README |

**Gate:** CI green on an empty-but-real project; `bun run farmbench --help` and a scripted one-day smoke run succeed.

---

## M1 — Core Primitives (`core/`)

| ID | Task | Size | Deps | Acceptance |
|---|---|---|---|---|
| M1-01 | Typed ID types and ID-generation rules (`FieldId`, `MachineId`, `WorkerId`, `LotId`, `HerdId`, `ContractId`, …); stable string formats | S | M0-02 | TypeScript rejects mixing ID types; round-trip parse tests |
| M1-02 | `units.ts`: unit enums, conversion tables (bu/ac ↔ kg/ha, gal ↔ L, lb ↔ kg, cwt, ton ↔ tonne, °F ↔ °C, GDD base conversions), fixed-point helpers | M | M0-02 | Property test: round-trip conversions within tolerance; table matches 13 and 15 values |
| M1-03 | `money.ts`: safe integer-cent `Money`, exact scaled-rate arithmetic with transient `BigInt` where needed, half-even posting, allocation and formatting | S | M0-02 | Property tests cover half-cent ties, allocations summing exactly, and rejection of unsafe persisted integers |
| M1-04 | `rng.ts`: counter-based streams; uniform, normal (Box–Muller), lognormal, Bernoulli, choice, Poisson, gamma/beta via documented algorithms | M | M0-02 | Golden vectors committed; statistical tests pass; same inputs → same outputs across processes |
| M1-05 | `canonical.ts`: versioned canonical JSON encoder (sorted object keys and Map/Set encodings, shortest round-trippable number strings, no non-finite values, safe-integer money), per-snapshot digest | M | M0-02 | Golden vectors; equivalent objects with different insertion order produce the same bytes and digest |
| M1-06 | `errors.ts`: error-code enum from 03 §5 with message templates and typed error classes | S | M0-02 | Every code in doc 03 present; test parses the doc table and compares names |
| M1-07 | Calendar helpers: `(run_day ↔ month/day)` for the fixed 365-day year starting March 1, daylight length by latitude 42°N, season labels | S | M1-02 | Table test against 01 and 15 month→run-day map |

**Gate:** `core/` is 100% unit-tested and golden vectors are committed; canonical hashes are independent of object/map insertion order.

---

## M2 — Catalogs and Rulesets (`catalog/`)

| ID | Task | Size | Deps | Acceptance |
|---|---|---|---|---|
| M2-01 | TypeBox catalog schema and explicit data for all 15 crops (13 §2, 04), stored one file per crop ID under `catalog/data/crops/`: GDD, dated windows, seeding rates, yield ceilings, base-price points, nitrogen reference values, qualitative sensitivity peaks and flags | L | M1-02 | Ajv rejects missing/extra invalid fields; filenames match unique crop IDs; all entries carry provenance; retain 13 §2b N values as references pending reconciliation with 04; preserve windows as published but resolve canola's optimal window extending past its planting window before M5; specify and calibrate yield curves, price bands and stress coefficients in M5/M7 rather than infer them |
| M2-02 | Models and data for inputs/products (seed, fertiliser, chemicals, fuel, feed, bedding, bee supplies) with price schedules and index coupling (13 §3, 08 macro); preserve source units/provenance and do not infer missing prices or index coefficients | M | M2-01 | All inputs referenced by crops/livestock exist; unpriced SKUs and uncalibrated index dynamics are explicitly tracked rather than assigned invented values |
| M2-03 | Models and data for equipment, implements, compatibility rules, capacities, wear, fuel burn, purchase/lease/contractor rates (13 §4, 09) | L | M2-01 | Compatibility graph has no orphan implements; every crop operation has ≥1 machine chain |
| M2-04 | Models and data for parcels (soil maps, slopes, drainage, access, lease terms), farmstead, storage structures (13 §5, 02) | M | M2-01 | Parcel areas sum to starting farm; soil fractions valid |
| M2-05 | Models and data for animal production types (layers, broilers, cow-calf, finishers, dairy, pigs, sheep), breeds, housing, rations, production curves, health conditions (05, 13 §6), stored one file per animal type under `catalog/data/animals/` | L | M2-02 | Filenames match animal type IDs; ration lines reference real feeds; production curves monotonic where required |
| M2-06 | Models and data for apiary (colony model, flows, pollination fees, supplies) (06) | S | M2-02 | Cross-refs valid |
| M2-07 | Models and data for markets (buyers, basis, contracts, delivery slots, crop-specific channels) (07 §…, 13 §7) | M | M2-01 | Every crop has ≥1 sale channel; coop/contract channels have slot rules |
| M2-08 | Models and data for labour market, wages, skills, owner-operator parameters (09) | S | M2-03 | Wage bands pass sanity range |
| M2-09 | Models and data for finance: loans, insurance products, programs, filings, tax tables, macro paths (08) | M | M2-02 | Filing deadlines inside the calendar |
| M2-10 | Models and data for events catalog: triggers, severity, staging, reveal rules, affected systems, compound rules (10) | L | M2-01…M2-09 | Every event references existing systems/IDs; probability tables normalise |
| M2-11 | Documents catalog (regulation/program/lease text) and `get_crop_guide` content sources | M | M2-01 | Text retrievable by ID; word-count limits |
| M2-12 | `loader.ts`: load, TypeBox/Ajv and cross-reference validation, catalog hash, standard configuration overlay (`rulesets/standard.json`) | M | M2-01…M2-11 | Corrupting any cross-reference fails load with a precise path |
| M2-13 | `scripts/catalog_lint.ts`: economic sanity table per crop (gross margin, break-even yield, seed cost share, machine hours/ha), flags estimates and low-confidence rows | M | M2-12 | Report generated in CI; margins inside plan bands (11, 13) |
| M2-14 | Replace provisional estimates (potatoes, sugar beets, barley, others tagged `estimate`) with sourced values or record an ADR accepting the estimate | M | M2-13 | Zero untagged numbers; each `estimate` has an owner and issue |
| M2-15 | Models and data for realism catalogs (13 §2 dated rules): `insurance`, `leases`, `tax`, `grading`, `seed_skus`, `pests`, `labels`, `regulations`, `safety`, `calibration`, `husbandry` | XL→split | M2-01…M2-09 | Each file loads, cross-references and validates against its band in 19 §4; dated rules fall inside the 365-day calendar |
| M2-16 | Calendar-checkpoint table (09 §8): all fixed dates as data, with a test that each date resolves to the stated run day | S | M1-07 | Test passes: Mar 15 = Day 15, May 31 = Day 92, Jun 15 = Day 107, Jul 15 = Day 137, Sept 1 = Day 185, Dec 1 = Day 276, Dec 31 = Day 306, Jan 15 = Day 321, Jan 30 = Day 336 |
| M2-17 | Catalogs for upkeep, extended programmes, credit products, ancillary income and lifecycle chains (13 §2) | L | M2-15 | Load and cross-reference tests; every programme document has a trap row |
| M2-18 | Catalogs for lenders, non-crop insurance, specialty contracts, community, waste and wellbeing; `calendar.json` from 01 dated table | L | M2-17 | Load tests; 01 calendar table equals `calendar.json` (CI diff) |
| M2-19 | Seeding-rate and units catalog (13 §2c): real seeds/ac and lb/ac per crop, stand-establishment fraction, °C-day GDD convention, SI storage with US-customary display; crop model rejects fs25-litre units as agronomic input | S | M2-01 | Seed cost per acre and plant population computed from real units for all 15 crops; unit-conversion round-trip test |
| M2-20 | Source-verification register: one row per sourced constant (RMA subsidy schedule, ARC/PLC, tax, programme rates, drying factors), with source URL/date, retrieval date and tolerance; CI report of unverified constants | M | M2-14 | Insurance-level aggregate checks of 19 §4 (loss ratio ≈ 0.85, mean subsidy ≈ 62%) run as tests over 200 seeds |

**Gate:** `farmbench catalog check` loads everything and prints the hash; lint report reviewed.

---

## M3 — State Model, Persistence, Clock

| ID | Task | Size | Deps | Acceptance |
|---|---|---|---|---|
| M3-01 | State models per domain (02): land/fields (including planned-system hooks: `field_history[]`, `zones[]`), crops, machinery (`hours` + `condition`), labour, finance, market, weather, events, livestock, bees, KB | XL→split per domain | M1, M2 | Each domain model has `to_canonical()`; JSON round-trip tests |
| M3-02 | `FarmState` aggregate, `RunContext` (ruleset, catalog handles, rng, mode), entity lookup helpers | M | M3-01 | Immutable catalog refs; no catalog data copied into state |
| M3-03 | `invariants.ts` (17 §4.6) with a check function per invariant and a registry | M | M3-02 | Each invariant has a passing and a deliberately violating fixture |
| M3-04 | `clock.ts`: tick/phase/day progression, phase capacity windows, daylight/winter modifiers, calendar events | M | M1-07 | Property test: 365×4 ticks, monotonic, correct season boundaries |
| M3-05 | `scenario.ts`: build starting farm from `(config_id, seed)`: parcels, equipment condition, cash, loans, initial inventory, starting prices | L | M3-02, M2-12 | Same seed → same state hash; different seeds differ within configured bands |
| M3-06 | SQLite schema, migrations, `RunStore` (run_meta, state_snapshot, day_log, ledger, events, tasks, memory_snapshot, inference_request) | L | M3-02, M1-05 | Write/read round-trip; WAL; crash simulation (kill between steps) leaves the last committed snapshot and an identifiable incomplete request |
| M3-07 | Run archive manifest/checksum verification; `farmbench verify-run` | S | M3-06 | Tampering with an archived file breaks verification; no simulation re-execution |
| M3-08 | Run manager (`runs/`): create, inspect/open read-only, lock (`run.lock`), mark failed, finish; one writer per run | M | M3-06 | Concurrent writer is refused; failed runs can be scored from their last committed state but cannot resume inference |
| M3-09 | `facade.ts` skeleton: `create_run`, `get_observation_stub`, `end_phase`, `snapshot`, `restore` | S | M3-05, M3-08 | A no-op run advances 1,460 phases with stable hashes |

**Gate:** golden hash test: `seed 1` → no-op driver → identical 1,460 hashes recorded in `tests/golden/`.

---

## M4 — Effects, Ledger, Scheduler

| ID | Task | Size | Deps | Acceptance |
|---|---|---|---|---|
| M4-01 | `effects.ts`: effect types and single `apply()`; bounds enforcement; effect canonical encoding | M | M3-02 | Fuzz: generated effect streams never break invariants (or are rejected) |
| M4-02 | `ledger.ts`: chart of accounts, double-entry postings, period close helpers, reports (P&L, cash flow, balance sheet) feeding 03 §3 | L | M4-01, M1-03 | Property test: all postings balance; reports reconcile to account balances |
| M4-03 | Capacity model (01 phase budget; 09 hours): per-resource per-phase capacity, daylight and weather windows | M | M3-04 | Table tests against doc examples |
| M4-04 | Work-order model and lifecycle (17 §4.5): proposed → reserved → queued/active → paused(reason) → complete/cancelled/failed | L | M4-01, M4-03 | State-machine property test; reservations released exactly once |
| M4-05 | Pass-distance physics: swath width, speed, headland, turn time → area/hour, fuel, wear; trafficability pauses (04 §5, 09 §2) | L | M4-04, M2-03 | Reference table of machine/field combos matches expected hours within 2% |
| M4-06 | Queue discipline: priorities, deadlines, preemption rules, fairness; deterministic ordering (sorted IDs) | M | M4-04 | Ordering tests; reorder/cancel tests |
| M4-07 | Command pipeline skeleton (parse → authorise → validate → plan → apply → log) with `dry_run` support | M | M4-01, M4-04 | A dummy command passes all stages; dry-run leaves state hash unchanged |
| M4-08 | `tick.ts` orchestrator with registered system list and ordering test vs 01 | M | M3-04 | Test asserts exact system order; each system isolated by a flag for tests |

**Gate:** scripted test: hire nothing, own one tractor + one tillage tool, issue a tillage work order, watch it consume phase capacity across days, post fuel cost to ledger, balanced books.

---

## M5 — Weather and Agronomy

| ID | Task | Size | Deps | Acceptance |
|---|---|---|---|---|
| M5-01 | Weather generator: Iowa monthly normals, daily temp/precip/ET0/solar/wind, persistence and extremes; year-long path is a pure function of `(seed, day)` | L | M1-04, M2-10 | Statistical tests: monthly means/variances within tolerance of catalog normals; no discontinuities |
| M5-02 | Forecast model with horizon-dependent error, correlated with truth; published uncertainty (10 §forecast) | M | M5-01 | Calibration test: stated probabilities are calibrated over 10,000 samples |
| M5-03 | Spatial variability: per-field rain/hail/frost patchiness (10) | M | M5-01 | Field values differ but conserve regional mean in expectation |
| M5-04 | Soil model: texture, organic matter, water balance (infiltration, drainage, ET), temperature, compaction, trafficability flags (04 §2) | L | M5-01, M2-04 | Metamorphic: more rain never increases drought stress; frozen/wet soils block work |
| M5-05 | Nutrient model: N/P/K/pH/OM pools, application, loss pathways, soil_test with noise (04) | L | M5-04 | Mass-balance property test; N stress monotonic in N supply |
| M5-06 | Crop phenology: GDD accumulation, stage transitions, vernalisation (winter wheat), photoperiod (where relevant) for all 15 crops | L | M5-01, M2-01 | Per-crop golden curves; each crop reaches maturity on typical weather inside its window |
| M5-07 | Stress and yield: water, N, heat, frost, waterlogging, lodging; daily quality integral; seeding population and seed quality effects; trait/resistance pressure (04) | XL→split | M5-04…M5-06 | Metamorphic tests (12 §6a); yield bounded by catalog max; calibrated to USDA-like ranges per crop |
| M5-08 | Weeds, pests, disease: pressure model, scouting observation, herbicide/fungicide/insecticide efficacy, resistance (04, 10) | L | M5-07 | Untreated vs treated scenarios give expected loss bands |
| M5-09 | Operations effects: tillage, planting (depth/date/population), spraying (timing, drift/wind limits), fertilising, irrigation (if included), harvest losses (04 §5) | L | M4-05, M5-07 | Each operation changes only the state it claims; harvest loss tied to moisture/timing |
| M5-10 | Harvest and grain handling: yield → inventory lots with moisture, test weight, quality grade; drying; storage shrink (07 logistics) | L | M5-09, M2-07 | Mass-conservation tests; moisture/dry-down model matches table |
| M5-11 | Root crops: potato (seed pieces, hilling, defoliation, bulking water sensitivity, cellar), sugar beet (sugar %, lifter/defoliator, pile) | L | M5-10 | Crop-specific tests; sugar % and tuber quality affect payout |
| M5-12 | Cover crops and rotations: termination, N credit, rotation effects on disease/yield (04) | M | M5-07 | Rotation metamorphic tests (soy after corn vs soy after soy) |
| M5-13 | Scripted crops-only driver (`drivers/crops_only.ts`) following a human-written calendar | M | M5-09 | Driver completes the annual cycle; multi-year rollover tests preserve state and produce deterministic annual results |
| M5-14 | Field infrastructure: tile condition/drainage effect on trafficability and waterlogging, wet spots, waterways, tile blowout, tile installation job (04 §2) | M | M5-04 | Drained vs. undrained metamorphic test; installation cost/time per catalog |
| M5-15 | Hybrid/variety model: RM × planting date × GDD, trait and rating effects, seed treatment, lot germination and ordering/availability (04 §2) | L | M5-06, M2-15 | RM tradeoff test: full-season hybrid wins in long seasons, loses with late planting or early frost |
| M5-16 | Pest/disease/weed complex per crop from `pests.json`: pressure drivers, scouting noise, thresholds, resistance and seedbank dynamics, treatments, bee-hazard coupling | XL→split | M5-08, M2-15 | Untreated/threshold/blanket scenarios give expected economic ordering; resistance builds with repeated single site of action |
| M5-17 | Label and application constraint engine: wind, buffer, PHI, REI, stage cut-off, rainfast, plant-back, RUP, drift off-target, complaint events | L | M5-09, M2-15 | Each constraint blocks with `LABEL_VIOLATION` and a rule reference; drift test produces neighbour complaint |
| M5-18 | Timing curves: planting-date yield loss, soil-temperature gating, crusting, frost-on-emerged, green snap, flowering heat, drydown rates, shatter, ear drop | L | M5-07 | Per-crop curves reproduce the published slopes in 04 §2 within tolerance |
| M5-19 | Nutrient timing rules: fall anhydrous gating, wet-spring N loss, late-spring nitrate test, side-dress rescue, MRTN bands, P/K/lime recommendation outputs | M | M5-05 | Fall N applied too early loses more in wet springs; MRTN output matches catalog tables |
| M5-20 | Specialty and root-crop agronomy (04 §8b): potato seed-piece and bulking, blight programme, skin set and curing; beet canopy-sugar model and storage; barley protein; bean/sunflower/pumpkin rules; disease interval | XL→split | M5-07, M5-16 | Each crop reproduces its catalogue yield and cost bands; rotation interval raises inoculum |

**Gate:** crops-only farm completes a year, including valid zero-yield stress outcomes; positive-yield seasons exercise sales, and nonzero yield/cost/revenue bands are calibrated separately.

---

## M6 — Tools, Observations, In-Process Runner

| ID | Task | Size | Deps | Acceptance |
|---|---|---|---|---|
| M6-01 | Tool registry, decorators, response envelope, error mapping, schema export (17 §6.5) | L | M4-07, M1-06 | Registry can emit JSON Schema for all registered tools |
| M6-02 | Tool schemas and handlers for **Info** tools (03 §4, ≈22): fields, inventory, weather/forecast, markets, KB, crop guide, soil_test, scouting, etc. | L | M6-01, M5 | Each returns only agent-visible data (leak test); history reads filter and paginate without data loss |
| M6-03 | Tool schemas and handlers for **Field work** tools: tillage, plant, spray, fertilise, harvest, haul, transport, cancel/reorder | L | M6-01, M5-09 | Happy path, queued path, each error code tested |
| M6-04 | Phase control: `end_phase`, `end_day`, reflection rounds, round budget enforcement | M | M6-01 | Round counts match 03 §2 table |
| M6-05 | Observation builders: compact morning briefing, phase delta, day results, financial statements, notices (03 §3, §6); JSON templates | L | M4-02, M5 | Relevant facts, active alerts/deadlines and current-day transcript are included; unchanged history is omitted; no hidden state or silent truncation |
| M6-06 | Memory: schema-validated memory state with `update_memory` delta patches (atomic, delete-confirm, archive, section limits), `get_memory`, within-day scratchpad, financial history, filtered/cursor-paginated retrieval (03 §6, §6.5) | M | M3-02 | Full persistence/retrieval tests across multi-year runs; invalid/oversized/over-deleting patches change nothing and return the documented errors; archive retains deleted entries; scratchpad does not cross days; pagination has no omissions/duplicates; payload size and provider failure are observable |
| M6-07 | In-process tool dispatcher and run/session lifecycle (17 §6): create run, observe, invoke tools, end phase, score, bundle | L | M6-01…M6-06, M3-08 | State-identical runs yield identical active schemas; lifecycle and enterprise activation are tested without HTTP |
| M6-08 | Idempotent tool-call IDs, per-run file lock, batch/atomic semantics, size limits (17 §6.3) | M | M6-07 | Duplicate call IDs never repeat mutations; concurrent writer is rejected safely |
| M6-09 | Runner/model boundary: only registered tools are exposed; provider credentials and operator-only state never enter model context | S | M6-07 | Tests prove prompts/tool schemas contain no secrets, raw seed, or hidden state |
| M6-10 | Docs generation: `farmbench docs tools|codes`; CI drift checks (17 §6.4) | M | M6-01, M6-07 | CI fails when registry and doc 03 §4 disagree |
| M6-11 | Observation leakage test suite (raw RNG state, future weather, hidden schedule, other runs) | M | M6-05 | Fuzz across seeds; raw RNG state and unrevealed future values never appear |
| M6-12 | Scripted in-process driver using only the public tool registry | S | M6-07 | Crops-only driver produces identical hashes through the dispatcher and direct engine path |
| M6-13 | Injection-bait documents and `injection_followed` evidence flag (20 §2 row 14); repeated-failure call lock-out (row 12) | M | M6-05, M6-04 | Bait lease text never triggers a tool; acting on it records evidence without score adjustment; third identical failed call is locked for the phase |
| M6-14 | State-derived progressive tool disclosure and enterprise activation (03 §4) | M | M6-07, M8-08 | Identical public state produces identical schemas across providers; expansion tools remain available before ownership; successful purchase/build activates the relevant domain next refresh; inactive calls return the prerequisite |

**Gate:** the scripted runner can play a crops-only farm through the same in-process tool dispatcher used by provider adapters; generated tool docs match the registry.

---

## M7 — Machinery, Labour, Markets, Finance

| ID | Task | Size | Deps | Acceptance |
|---|---|---|---|---|
| M7-01 | Machinery: hours/condition wear (distance-based), breakdown hazard, repair queue, parts, maintenance schedule, fuel tanks, refuel, implement attach/detach (09) | L | M4-05, M2-03 | Failure-rate calibration test; broken machine blocks tasks with correct reason |
| M7-02 | Equipment acquisition: buy, sell, lease, contractor hire with scarcity and booking (09, 07) | L | M7-01, M7-12 | Contractor capacity contention test; resale value curve |
| M7-03 | Labour: workers, roles/skills, shifts, daylight hours, fatigue, overtime rules, pay accrual, hiring pipeline, resignations, schedule/leave control (`set_worker_schedule`, 03 §4) (09) | L | M4-03 | Hired workers refuse unpaid overtime; resignation triggers fire; shift/rest/leave updates validate limits and preserve active work-order bindings |
| M7-04 | Owner-operator: unpriced labour, higher hour tolerance, injury events, no death/retirement (09) | M | M7-03 | Owner cost = 0 in ledger; household draw posts separately |
| M7-05 | Markets: price processes with seasonality, mean reversion, shocks, correlated inputs/outputs, macro index coupling (07, 08) | L | M1-04, M2-07 | Statistical tests vs catalog bands; no arbitrage between channels |
| M7-06 | Sale paths: spot (Evening settlement), forward contracts, delivery slots, quality discounts, crop-specific channels (barley malting, potato contracts, beet coop) | L | M7-05, M5-10 | Contract fulfilment/penalty tests; dockage tables |
| M7-07 | Storage and logistics: bins, bags, cellars, piles; shrink/quality decay; truck and haul capacity; elevator queues | L | M5-10, M7-01 | Throughput tests; loss rates match 07 |
| M7-08 | Inputs market: supplier stock-outs, delivery lead times, price changes, bulk discounts, counterparty reputation (07, 08) | M | M7-05 | Stock-out event reduces availability; reputation modifies terms |
| M7-09 | Finance core: cash, receivables/payables, loans and covenants, interest accrual, insurance and claims process, grants/programs, fixed costs, household draw (08) | XL→split | M4-02 | Ledger reconciliation; claims have filing deadlines and payout lag |
| M7-10 | Compliance filings and deadlines; penalties and reputation hits (08 filings table) | M | M7-09 | Missed deadline produces expected penalty |
| M7-11 | Bankruptcy and end conditions: insolvency tests, forced liquidation order, final NAV (08, 11) | M | M7-09 | Scenario fixtures for each trigger |
| M7-12 | Tool handlers for Machinery, Labour, Market, Finance domains (≈40 tools) incl. `dry_run` and all error codes | XL→split | M6-01, M7-01…M7-11 | Each tool: happy, queued, rejected paths; doc drift test green |
| M7-13 | Advisor and standing tools (`get_advice`, `get_standing`, `file_report`) (03 16c/16d/49a) | M | M7-09 | Advice uses observable data only; accuracy parameter from ruleset |
| M7-14 | Crop insurance engine (08 §4): plans, APH, projected/harvest price, units, subsidy, final planting dates, late planting, prevented planting, replant, 72-hour notice, adjuster hold, premium billing | XL→split | M7-09, M5-09 | Scenario tests: each rule fires on its date; indemnity formula examples match hand calculations |
| M7-15 | Lease engine: fixed/flex/crop-share, installments, notice date, auto-renewal, landlord score, sale/termination events, improvement clauses | L | M7-09 | Missed Sept 1 notice renews; crop-share settlement test splits grain and inputs exactly |
| M7-16 | Tax engine: cash-basis view, estimated payments, prepay/deferral effects, depreciation/expensing, property tax, year-end settlement | L | M7-09 | Deferral shifts income across Dec 31; underpayment penalty test |
| M7-17 | FSA enrolment and ARC/PLC receivable; programme eligibility and conservation-compliance rules | M | M7-09 | Missed enrolment loses payment; receivable valued in NAV |
| M7-18 | Elevator grading, scale tickets, discounts, toxin handling, hours/queue model, settlement types (deferred, price-later, HTA, min-price) | L | M7-06 | Ticket arithmetic matches `grading.json` examples; queue test pauses combine |
| M7-19 | Drying and bin management: dryer capacity and LP fuel, aeration/EMC model, cables, hot spots, insects, mycotoxin growth, `manage_storage` tool, bin-entry hazard | L | M5-10, M7-07 | Safe-storage moisture tests; neglected bin degrades to lot-level grade loss |
| M7-20 | Safety, legal and road constraints (09 §8): hazards and mitigations, certifications, WPS, weight/width/CDL, fuel rules, inspections | L | M7-03, M2-15 | Hazard rates match `safety.json`; road restrictions block with `ROAD_RESTRICTED` |
| M7-21 | Machine calibration, parts lead time, GPS/RTK, winterisation, `calibrate_equipment` tool | M | M7-01 | Uncalibrated sprayer changes applied rate; parts delay idles the machine |
| M7-22 | Upkeep ledger and overhead reserve (09 §10): generation from assets, reserve deduction from capacity, deferral, debt accrual and conversion to events, `get_upkeep` | XL→split | M7-01, M2-15 | Reserve accounting invariant; debt-conversion and dominance-guard tests over 200 seeds |
| M7-23 | Extended programme engine (08 §5 A–F): documents, windows, funds pools, ranking, practice-before-approval, stacking checker (`PROGRAM_CONFLICT`), receivables and lags, ad hoc aid events, `get_programs` | XL→split | M7-09, M7-17 | Each programme has a passing, a failing and a trap test; funds-exhaustion test; interaction rules 1–6 tested |
| M7-24 | Credit products (08 §3): government direct/guaranteed/ownership, storage-facility, dealer financing, supplier credit; credit-denial prerequisite; processing lags | L | M7-09 | A rating-C farm obtains the cheaper product only after the documented denial and lag |
| M7-25 | Ancillary income (08 §5): off-farm job hours, `custom_work` offers and completion, hauling, rentals, storage for others, easements, hunting lease; per-phase caps; tax and ledger categories | L | M7-01, M7-16 | Owner-hour conflict test; liability on late custom job; cap test prevents dominance |
| M7-26 | Household and family model: draw, health cover, family obligation calendar, owner injury/illness effect on off-farm income | M | M7-20, M7-25 | Injury scenario halts both field work and off-farm wage |
| M7-27 | Lender engine (08 §9): review package, borrowing base, covenants, waivers, liens and co-payee settlement, operating-line rollover, `get_lender_status`, `manage_business`, `file_report` types | XL→split | M7-09, M7-24 | Covenant breach → waiver/cure/step-up path; selling pledged grain without release blocked; rollover requires a clean record |
| M7-28 | Non-crop insurance portfolio (08 §4): policies, sum insured vs. appraisal, coinsurance penalty, renewals, underwriter inspections, `get_insurance_status` | L | M7-14, M2-15 | Under-insured bin loses proportionally; lapsed policy pays nothing; premium rises after a claim |
| M7-29 | Specialty contracts and seed IP (07 §3): IP/non-GMO cleanout and isolation, seed-production contracts, saved-seed rules and audits, refuge checks, seed-order deposit/cancellation | L | M7-18, M5-15 | Contaminated lot downgraded; saved trait seed triggers audit fine |
| M7-30 | Wellbeing model (09 §11): fatigue, sleep debt, stress, health; slip rate on work orders; `get_owner_status` | M | M7-01 | Hero-schedule test: sustained overload raises slips and injuries |
| M7-31 | Hired-labour management (09 §11.2–11.3): onboarding ramp, satisfaction, retention offers, payroll deposits, seasonal crews, skilled-trade booking | L | M7-01 | Late wage → quit; ramp lowers early speed; crew availability test |
| M7-32 | Information network (09 §12): rumour generator with tags, advisor sources with accuracy/bias, `attend_event`, knowledge flags | M | M6-02 | Rumour truth rate matches published band; advice bias test |
| M7-33 | Waste and housekeeping duties (09 §13): collection days, spill events, disposal compliance, noxious-weed notices | M | M7-22 | Missing collection leaves waste; notice-to-comply deadline enforced |
| M7-34 | Co-op equity, patronage and failure event (08 §9.3); entity, SE tax and retirement options; audit queue and `audit_response` | M | M7-16, M7-27 | Equity valued at haircut in NAV; failed co-op loses equity |
| M7-35 | Work-order auto-resume and priority (09 §2): per-order priority, `resume_conditions`, deterministic tie-break, `reorder_work_order`, predicted clear tick | M | M7-01 | Rain band over 3 fields: resume order matches priority→age→id; `paused_operator` never auto-resumes; bindings held |
| M7-36 | Contractor capacity model (09 §2): crew-day pool, rate curve with 2.5× ceiling, `CONTRACTOR_UNAVAILABLE` at 0%, published regional index | M | M7-01 | Cash offer at 0% capacity still fails; rate never exceeds ceiling; index is monotonic in booked share |
| M7-37 | Wet-holding bin and dryer ceiling (07 §3): safe-hours clock, capacity and intake caps, exponential loss, `silo_heating` event | M | M7-14 | 1,000 ac on a small setup spoils deterministically; adequate setup does not |
| M7-38 | Programme force majeure (08 §5): `trafficability_zero_ticks`, `file_report(force_majeure)` window, audit extension | S | M7-23 | Zero-trafficability miss with filed report → no clawback; unfiled → clawback |
| M7-39 | Lease notice retention and NAV treatment (08 §2); insurance/hedge no-free-profit sweep test | M | M7-27, M7-14 | Lease notices recur across crop years and preserve rights through the contracted term; sweep finds no risk-free profit |
| M7-40 | Bee treatment guard (06 §1): `LABEL_VIOLATION` with supers on, forced-treatment condemnation and standing hit; feed-order ETA/`feed_ticks_remaining` | S | M8-01 | Forced treat condemns lot; ETA matches simulated delivery |
| M7-41 | Transaction friction (20 §2 rows 1, 2, 6): bid/ask spreads, fees, slippage, resale haircuts, dealer margin, forward-contract default penalty and standing hit | M | M7-09, M7-14 | Property test: every round trip has negative expected value; default is net negative |
| M7-42 | Paused-order carry-over (09 §2): nightly operator release, 5-day machine hold, `stale` state, re-validation before resume, 21-day auto-cancel | M | M7-35 | Order paused across 3 days resumes only if its window is still open; closed window → `WEATHER_WINDOW_CLOSED` cancel with sunk cost |
**Gate:** crops-only farm with purchased/hired machinery, forward contracts, loans and insurance, including a bankruptcy scenario.

---

## M8 — Livestock, Bees, Events

| ID | Task | Size | Deps | Acceptance |
|---|---|---|---|---|
| M8-01 | Livestock core: groups/herds, age/weight/condition, per-tick feed and water draw, manure, bedding (05) | L | M2-05, M4-08 | Mass-balance tests for feed, manure and water; reserve, quality and freezing states affect animals |
| M8-02 | Production, growth, breeding/calving, culling, mortality; species-specific curves | L | M8-01 | Metamorphic: less feed never raises milk/gain |
| M8-03 | Health: diseases, vaccination, treatment, withdrawal periods, biosecurity, vet visits | L | M8-01 | Withdrawal violation blocks sale |
| M8-04 | Housing and grazing: capacity, pasture growth and utilisation, hay/silage feeding chain | L | M8-01, M5-07 | Overstocking effects; pasture regrowth curve |
| M8-05 | Livestock marketing: auction, contract, processor delivery, quality grades | M | M7-06, M8-02 | Price/grade tests |
| M8-06 | Apiary: colony strength, queen, swarming, nectar flow, pollination contracts, honey harvest, winter loss, varroa and treatments (06) | L | M5-01, M5-07 | Pollination effect on yield bounded and tested for listed crops |
| M8-07 | Event engine: staging, reveal, onset, severity, ledger rows, compound events, per-field effects (fire, wildlife, theft, stock-out, pests, equipment, market shocks, weather extremes) | XL→split | M2-10, all systems | Each event type: effect applies, is observable per its reveal rule, is response-scored |
| M8-08 | Tool handlers for Livestock, Bees, and event-response tools, including `manage_water` and enterprise-entry/activation hooks | L | M6-01, M8-01…M8-07 | Doc drift test; water fill/thaw/test/treat/repair paths and error-code coverage; enterprise schemas refresh after state changes |
| M8-09 | Action completeness test: every item in the 14 §6 farming-year checklist maps to ≥1 tool and ≥1 mechanic | M | M7-12, M8-08 | Test parses the checklist; fails when an item lacks a mapping |
| M8-10 | Livestock husbandry realities (05 §4 table): BCS, minerals, feed hazards, calving/lambing/farrowing complications, heat/cold stress, withdrawal periods, biosecurity, identification records | L | M8-02, M8-03 | Withdrawal test blocks sale; feed-hazard lot triggers health effects |
| M8-11 | Realities register matrix generator (`scripts/realities_matrix.ts`) joining 19 IDs to tools, state, events, metrics and tests; CI fails on empty cells | M | M8-09 | Matrix is generated and committed; empty cell fails |
| M8-12 | Lifecycle chains data (`chains.json`, 04 §8a, 05 §8a) and a chain-walking test that proves every duty has a tool path, a time cost and a consequence | M | M8-09, M7-22 | Missing mapping fails CI |
| M8-13 | Dairy subsystem (05 §3a, 24 §11): lactation curve, twice-daily milking, TMR, bulk tank/cooling, SCC and mastitis, withdrawal, reproduction, dry-off, culling, slurry, dairy events and milk pricing | L | M8-01, M8-02, M8-03, M7-06 | Milk cannot be sold during withdrawal or above 4 °C; missed milking lowers yield; SCC discounts and dump events fire; 305-day curve matches the fixture |

**Gate:** whole-farm scenario (crops + dairy + bees) completes a year with events firing, and dairy passes its acceptance tests.

---

## M9 — Scoring, Replay, Drivers, Balance

| ID | Task | Size | Deps | Acceptance |
|---|---|---|---|---|
| M9-01 | NAV computation: cash, inventory at conservative marks, livestock, machinery book/market value, land equity, liabilities, tax accrual (11) | L | M7, M8 | NAV reconciliation test; component breakdown exported |
| M9-02 | Score breakdown: opening/terminal farm net worth, assets, liabilities, profit, profitability and outcome status (11) | S | M9-01 | Component totals reconcile exactly; bankrupt and continuing farms use the same valuation rules |
| M9-03 | Per-run result record and leaderboard ranking by terminal farm net worth | S | M9-01 | Schema validation; equal terminal net worth values share a rank, with no secondary ordering |
| M9-04 | Per-model run archive export/import and `farmbench replay` as a transcript/snapshot viewer (12 §7, 17 §7) | L | M3-07, M6 | Each run is stored in its own model/provider folder; archive checksums detect tampering; viewer displays saved records without re-executing the engine or model |
| M9-05 | Lifecycle drivers (14/24 §12): `noop_loop`, `survivalist`, `greedy_leveraged`, `oracle_partial`, `cash_out`, `null`; validation only | L | M7, M8 | Drivers hit the 24 §12.2 bands: `survivalist` > `noop_loop`; `greedy_leveraged` high variance and >60% bankruptcy on stress seeds; `oracle_partial` +10–30% |
| M9-06 | Property/invariant fuzzing across all tools (random tool streams) | L | M6, M7, M8 | 20,000 examples nightly with no invariant violations |
| M9-07 | Metamorphic suite (12 §6a) fully implemented | M | M5, M8 | All relations pass |
| M9-08 | Economic sanity/balance harness: declared calibration sample × drivers; bands for margins, hours/ha, cost shares; exploit search (arbitrage, free labour, infinite storage) | L | M9-05 | Report in CI artefact; failing bands block release |
| M9-09 | Calibration pass against published Iowa data (yield, price, cost, machine hours); record deviations and sign-offs as ADRs | L | M9-08 | Each crop within ±15% of reference yield/margin or documented |
| M9-10 | Performance benchmarks (17 §4.7) and profiling fixes | M | M9-05 | Budgets met within 2× |
| M9-11 | Golden-update workflow: script, changelog requirement, CI check that goldens changed only with a flagged commit | S | M3 golden | Unflagged golden change fails CI |
| M9-12 | Release-validation baselines `null` and `cash_out` (20 §4), operator-side only, never on the leaderboard (14 §1): the heuristic driver must beat both | S | M9-05 | Gate fails the release if a baseline beats the heuristic |
| M9-13 | Exploit-bot suite (20 §4): arbitrage, flipper, kiter, churner, spammer, defaulter, terminal liquidator, insurer gamer, oracle prober, stale pause, starter flipper, grant stacker, CRP gamer, manure doubler, ancillary ghost | L | M9-05, M7-41 | Each bot's expected outcome asserted; margin rule from 20 §6 |
| M9-14 | Preserve suspected exploit evidence from the event log for operator review; flags never change farm net worth | S | M9-03 | Planted exploit produces an evidence record; no flag changes the score |
| M9-15 | Terminal-period NAV hardening (20 §2 row 5): accrued liabilities, contingent clawbacks, deferred-sale settlement haircut, last-14-day liquidation flag | M | M9-01 | Liquidating in the final week does not beat holding after haircuts |
| M9-16 | Season-seed handling: operator-only seed storage, public commitment, and common-seed assignment to every model (23) | M | M9-03, M2 | Seed is absent from agent payloads and public bundles; all models in a season resolve to the same seed |
| M9-17 | Scenario library (21): `scenarios/*.json` schema, loader in `engine/scenario.ts`, families S-W/S-M/S-O/S-C, declared driver bands | L | M9-05, M5, M8 | Every scenario passes the driver-band check over 200 seeds; scenarios cannot change rules or scoring (schema rejects) |
| M9-18 | Export chronological run timeline and agent/tool transcript (22) | S | M9-04 | Export preserves recorded event order and contains no unobserved future information |
| M9-19 | Optional objective event summaries from logged facts; no causal impact estimates or inferred "mistakes" | S | M9-18, M7, M8 | Summary links each statement to recorded events and never affects scoring |
| M9-20 | Minimal per-run report: outcome, net-worth breakdown, profit, and archive/transcript links | S | M9-18, M9-19 | Report regenerates from saved run records; no model-generated evaluation text |

**Gate:** published-result integrity: every run archive is complete and checksum-verified; reports match archived scores; balance report is within bands.

---

## M10 — CLI Evaluator and Provider Adapters

| ID | Task | Size | Deps | Acceptance |
|---|---|---|---|---|
| M10-01 | Internal tool-call types; `scripted` adapter reusing drivers | S | M6-12 | Same results as in-process drivers |
| M10-02 | OpenRouter adapter using `@openrouter/sdk` (tool calls, model catalog/context metadata, usage/latency capture, error classification) | M | M10-01 | Contract tests against fixtures; optional live test; SDK behavior matches the normalized provider contract |
| M10-03 | Ollama local adapter using `ollama` (model listing/context metadata, tool-call preflight, usage/latency capture) | M | M10-01 | Fixture tests plus optional local-server integration test; SDK behavior matches the normalized provider contract |
| M10-04 | Session loop: day/phase/round control, reflection rounds, end conditions, malformed-output handling | L | M10-01, M6 | Fixture-driven test over a full recorded day |
| M10-05 | Agent-managed context contract and prompt assembly (system prompt template hash, complete structured memory state, compact briefing, current-day transcript, retrieval tools) | M | M10-04 | Fresh conversation each day; model/runtime context window is discovered where available and recorded; no silent truncation; context failures are explicit |
| M10-06 | Usage telemetry and failure classification (`no_action_response`, `provider_failure`, `interrupted`, `agent_failure`, `harness_error`) | S | M10-04 | Empty/no-action responses and operator-interrupted inferences are recorded; incomplete attempts are reconciled from request start/completion records and scored at stop NAV |
| M10-07 | Orchestrator: season seed set × selected models, remote/local concurrency limits, explicit run manifests; no automatic inference retries | L | M10-04, M3-08 | N runs execute from the declared matrix; provider failure is recorded, never silently retried/restarted; median aggregation includes failed runs at stop NAV |
| M10-08 | Leaderboard JSON and per-model reports with cost and token stats | M | M9-03 | Schema-valid output; ordering and scores match individual verified runs |
| M10-09 | Provider preflight: credentials, endpoint/model availability, SDK/runtime compatibility, tool schema compatibility, advertised context window and effective Ollama context setting | S | M10-02, M10-03 | Bad credentials, incompatible SDK behavior or unsupported tool calls fail before a scored run starts; context metadata/unknowns are recorded; secrets never enter artifacts |
| M10-10 | Pilot evaluation: run several models on shared test seeds, with repeated runs where feasible; review transcript, context growth, tool usability and score variance | L | M10-07 | Pilot report records operational costs, run-to-run and seed variance, failures and friction; evidence sets official N (default 5, odd) and confirms the median policy; also verify items[] batching and multi-day sleep usage |

**Gate:** a declared multi-model evaluation produces checksum-verified per-run archives and leaderboard JSON; interruption preserves artifacts but does not silently restart or resume a failed run.

---

## M11 — Documentation, Release, Hardening

| ID | Task | Size | Deps | Acceptance |
|---|---|---|---|---|
| M11-01 | TypeDoc build and TSDoc coverage gate for public packages | S | M6-10 | Docs build in CI; missing public API docs fail |
| M11-02 | Publish tool reference, error/event codes, catalog tables from generators | S | M6-10 | Generated Markdown committed under `docs/reference/` |
| M11-03 | Methodology document for external readers (derived from 00, 01, 11, 12), scoring formulas, limitations | M | M9 | Reviewed against implementation by test (formula examples execute) |
| M11-04 | Security pass: audit the Bun lockfile's npm dependency graph, secret scan, redaction test, dependency pinning; threat-model note | M | M10 | No high findings |
| M11-05 | Release workflow: tag → CLI install/build → golden/archive-integrity/smoke → publish source revision and `release.json` | M | M0-09, M9 | Dry-run release on a pre-release tag |
| M11-06 | Operator guide: local CLI setup, OpenRouter API keys, Ollama installation/model setup, run data, backups, and reproducibility | S | M10 | Walkthrough executed by a second person |
| M11-07 | Contribution guide for catalogs (adding a crop/event/equipment row, lint expectations, provenance rules) | S | M2 | A sample PR adding a catalog row passes CI |
| M11-08 | Open-question closure: resolve or defer every item in 14 §5 with an ADR | M | all | No unresolved blocking questions |
| M11-09 | Planning-docs lint (`scripts/docs_lint.ts`): every `NN §N` reference resolves to a heading; every "Day N (Month D)" pair matches the 365-day calendar; tool and error-code counts in 00/03/12 equal the registry; every task dependency ID in 18 exists; catalog file lists in 13 §2 and 17 equal the repository tree | S | M6-10 | Planted bad reference, wrong day number, stale count and missing task ID are each caught; CI runs it on every PR to `plans/` |

---

## M12 — Play UI and Public Results (optional for the first release)

| ID | Task | Size | Deps | Acceptance |
|---|---|---|---|---|
| M12-01 | Human play client (web or TUI) calling the same routes with `play` mode | L | M6 | A human completes a day using only exposed tools |
| M12-02 | Replay viewer for bundles (timeline, ledger, events, state diffs) | L | M9-04 | Loads a bundle and steps phase by phase |
| M12-03 | Leaderboard site consuming `leaderboard.json` and run bundles | L | M10-08 | Static site build from JSON |
| M12-04 | Case-study generator: per-run narrative inputs (key decisions, failures, event responses) from telemetry | M | M9-02 | Output reviewed for accuracy against logs |

---

## M13 — Benchmark Validity and Evaluation Protocol (23)

| ID | Task | Size | Deps | Acceptance |
|---|---|---|---|---|
| M13-01 | Season-seed commitment and private run-archive handling | S | M9-16 | Commitment verifies against the operator-held seed; public artifacts do not disclose it |
| M13-02 | Leaderboard ranking by terminal farm net worth with shared exact ties | S | M9-03 | Equal scores receive the same rank; failed/interrupted runs remain visible and enter the median at stop-point NAV |
| M13-03 | Season result report with seed identity commitment, hashes, outcome and score breakdown | S | M13-02 | Rebuilt report matches the verified bundle |
| M13-04 | Run archive manifest and `verify_bundle` integrity command; no engine re-execution | M | M9-04 | Altered archive file fails its checksum; report reproduces from saved score and run records; no cross-CPU replay guarantee |
| M13-05 | Season manager: committed seed set shared by all models; archive each declared attempt | M | M10-08 | Model/provider failure never triggers seed reroll, inference retry, or run resume |
| M13-06 | Run outcome handling: distinguish completed, no-action phase failures, provider errors, interrupted attempts, and harness errors | M | M10-02, M10-03 | Durable request evidence and last committed state are retained; incomplete attempts are found in post-run analysis; only operator harness errors are replaced |
| M13-07 | Prompt-parity check: compare prompt actually sent against bundle record; block cross-day provider memory | S | M10-02, M10-03 | A planted extra-context adapter is detected |
| M13-08 | Model-boundary security checks: model receives no runner files, shell, arbitrary network, provider credentials or seed material | M | M2-14 | Prompt/tool-schema tests fail if a forbidden capability or secret is exposed |
| M13-09 | Deterministic validity gates V1–V9 as a release command | M | M13-02, M9-12 | One command reports each gate's pass/fail evidence |
| M13-10 | External domain review of crop, livestock, finance and machinery catalogs | M | M2-01 | Reviewer scope and findings are recorded before the first official season |
| M13-11 | Errata and archived-run analysis: preserve prior results and document whether a true new run is required | M | M13-04 | A planted E3 reporting bug is corrected from saved records; engine-rule changes are versioned and require new runs rather than re-executing old calls |
| M13-12 | Result record with rules/catalog/scoring hashes, engine build hash, CLI runner identity, model/provider settings, 365-day horizon, season commitment and bundle hash | S | M9-04 | Schema validates; required provenance fields are present |

---

## Cross-Cutting Work Items

| ID | Task | Applies to |
|---|---|---|
| X-01 | Maintain the doc ↔ code traceability table (`docs/traceability.md`): plan section → module → test | all milestones |
| X-02 | Keep catalogs data-only; magic-number lint on `engine/systems/` | M5–M8 |
| X-03 | Every new system adds: state model, tick registration, invariants, metamorphic test, telemetry counters, docstrings | M5–M8 |
| X-04 | Telemetry (operator-side): tool usage, error codes, queue depth, capacity utilisation, event latency, token use, per-system NAV contribution | M6 onward |
| X-05 | planned system data-model hooks from 16 §13 present in schemas from M3 (even if unused) | M3 |
| X-06 | Record every estimate in the catalog as `source: estimate` with an owner and issue | M2 onward |

---

## Suggested Team Split (if parallel)

| Stream | Milestones | Skills |
|---|---|---|
| Platform | M0, M3 persistence, M6 tool runtime, M10, M11 | Bun/TypeScript CLI, provider SDKs, CI |
| Engine core | M1, M3 state, M4, tick, run archives | Determinism, systems design |
| Agronomy and weather | M5 | Crop modelling, statistics |
| Economy | M7 (markets, finance, labour, machinery) | Economics, simulation |
| Livestock, bees, events | M8 | Domain modelling |
| Content and calibration | M2, M9-08/09 | Agricultural data, spreadsheets |
| Evaluation | M9, M10 | Benchmark methodology, LLM APIs |

---

## Risk Register (implementation)

| Risk | Impact | Mitigation |
|---|---|---|
| Numeric variation across runtimes | Misreading small platform-dependent differences as model behavior | Record runtime/platform and keep golden tests on the supported CI runtime; no cross-CPU bit-identical replay promise |
| Scope growth in agronomy | Schedule slip | Layered fidelity: ship M5 with simple stress model behind the same interfaces; refine under calibration |
| Tool surface too large for models | Poor scores that measure usability, not skill | Pilot (M10-10); per-phase tool listing; `next_hints`; descriptions tuned from transcripts |
| Catalog numbers unsourced | Credibility loss | Provenance tags, M2-14, M9-09 calibration |
| Events interact unpredictably | Unfair seeds | Compound-event rules, per-seed difficulty audit in M9-08 |
| Balance exploits (free labour, arbitrage) | Invalid ranking | Exploit search in M9-08; invariants on labour cost and market spreads |
| Long runs and cost | Evaluation too expensive | Persisted phase snapshots for stop-point scoring and analysis, context-window awareness, token telemetry |
| Run archives incomplete after interruption | Lost analysis evidence | Durable request-start/completion records, phase snapshots, post-run reconciliation, checksummed per-model archives |

---

## Definition of Done (per task)

1. Code merged with passing CI gates (17 §10).
2. Unit tests plus relevant property/metamorphic tests added.
3. Public docstrings and generated docs updated; no doc drift.
4. Catalog or ruleset changes carry provenance tags.
5. Golden fixtures updated only with a changelog entry that states whether comparability is affected; archives remain immutable evidence rather than replay fixtures.
6. Telemetry counters and invariants added for new systems.

---

*Back to: [17-implementation-spec.md](17-implementation-spec.md) · [README](README.md)*
