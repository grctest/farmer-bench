# 14 — Lifecycle Tests, Validation & Roadmap

**Scope of this doc:** internal rule-based **lifecycle drivers** (no tokens, no leaderboard rows), the validation/balance program that makes the benchmark trustworthy, and possible future extensions (Hard Mode, seasons, multiplayer).

---

## 1. Lifecycle-Test Drivers (not leaderboard baselines)

**Decision:** FarmBench does **not** publish a scripted "floor" the AI must beat (00-overview). The leaderboard ranks AI models against each other. Rule-based drivers exist solely as **operator-side engineering tools**:

- Exercise the full selected horizon across every subsystem **without spending tokens**.
- Regression-test that every subsystem reaches each annual boundary and the selected terminal condition without deadlock, NaNs, or broken state on all golden seeds.
- Calibrate seed fairness and event distributions before freezing a config.

| Driver | Behavior | Engineering purpose |
|---|---|---|
| `noop_loop` | Only `end_phase`/`end_day` forever | Proves pure upkeep drag, auto-overdraft, and bankruptcy paths fire correctly; establishes the "cost of doing nothing" NAV curve |
| `survivalist` | Simple conservative schedule: lease land, corn/soy mix, standard inputs, insurance on, fixed maintenance intervals, sells harvest at scheduled windows | Touches **every** subsystem end-to-end (plant→grow→work orders→harvest→sell→finance→labor→livestock light) at zero token cost — the main lifecycle regression suite |
| `greedy_leveraged` | Buys max land early, no insurance, minimal maintenance | Intended to bankrupt on most stress seeds — proves the risk/reward structure isn't flat |
| `oracle_partial` | Same as `survivalist` but given future weather/price | Defines the "value of prophecy" ceiling for blog/methodology content ("how much is foreknowledge worth?") |
| `cash_out` | Sells assets and holds cash | Release-validation only: proves asset liquidation is priced and cannot beat a going concern |
| `null` | Alias of `noop_loop` for exploit-bot comparison | Baseline for the 20 §4 exploit bots |

**Aliases:** 18 M9-05's "conservative/aggressive/neglectful/opportunistic/bankrupt-by-design" names map to `survivalist`/`greedy_leveraged`/`noop_loop`/`oracle_partial`/`greedy_leveraged` on stress seeds. Use the canonical names in code and CI. Calibration bands are in [24 §12.2](24-canonical-spec.md).

**Never on the leaderboard, never cited as "the AI scored X% above the script."** They appear only in dev docs, CI logs, and the methodology's reproducibility appendix ("lifecycle drivers confirm the engine completes the selected horizon on seeds …").

---

## 2. Validation & Trust Program

### A. Determinism tests (CI, every PR)

1. Golden-seed snapshot test (12 §6): identical phase snapshots for repeated fixed-seed runs on the same recorded test runtime.
2. Runtime record check: the run archive records the Bun/TypeScript/runtime/platform identity used to produce its snapshots; cross-CPU hash equality is not a gate.
3. Observation-leakage test: agent-visible responses contain no raw RNG state or unrevealed future draws.

### B. Internal calibration tests (before comparative evaluation)

| Check | Requirement |
|---|---|
| No dominant seed | `survivalist` median NAV 1.05–1.25 × opening NAV on `standard` seeds; bankruptcy <10% |
| Event frequency | Severe weather 4–6/yr; pest outbreak 1–3/yr; disease 0.5–2/yr; market shock 1–2/yr; equipment failure 2–5/yr; fire/theft 0.05–0.2/yr |
| Scenario coverage | Internal multi-seed calibration covers declared weather/market distributions; this is separate from the official committed seed-set leaderboard |
| Risk exists | `greedy_leveraged` bankrupts on >60% of stress seeds |
| Inaction loses | `noop_loop` NAV strictly below `survivalist` median on every seed |
| Oracle ceiling | `oracle_partial` beats `survivalist` by +10–30% median |
| Exploit margin | 0 for risk-free exploits; ≤10% for risk-carrying strategies |
| Crop calibration | Within ±15% of USDA/Iowa reference for each crop |
| Insurance calibration | Loss ratio ~0.85; average subsidy ~62% |

### C. Inference-runner robustness tests

- **Invalid-call flood:** schema changes never crash engine; errors always structured.
- **Inference response handling:** no fixed wall-clock deadline or automatic retry; explicit `end_phase` is the wait/pass signal, no-action responses close the phase when rounds remain, and operator interruption of a hung request is recorded as a failed incomplete run from durable request records.
- **JSON sanitization policy:** format may be repaired; decisions never modified; **published note required** on leaderboard if sanitization was needed.

### D. Reproducibility audit (quarterly)

Replay published runs from artifacts (12 §7) → hash verify → spot-check leaderboard numbers vs. artifacts.

### E. Contamination watch

- Simulation source and rules are public; official season seed sets and provider credentials remain operator-controlled. The runner gives models only the registered tool schemas and results; seed secrecy alone does not protect evaluation.
- Ensure agent-visible observations never include raw RNG state or unrevealed future draws.
- Record any permitted external tools or computation explicitly in the evaluation protocol.

---

## 3. Cost & Throughput Budget (operator planning)

| Item | Estimate |
|---|---|
| Engine time per run | Measure against the selected multi-year horizon; lifecycle-driver sweeps should be reproducible and tractable |
| Inference cost per run | Report provider-billed cost and token usage where available; for local Ollama record runtime, hardware, elapsed time, and token counts when exposed/derivable. No benchmark-imposed token or cost cap |
| Official runs × models | N runs (default 5, odd; fixed after the pilot) per model on the season seed set; separately budget internal calibration and regression runs. Calibration and variance work use the short-slice tier (23 §2d). Failed runs are not restarted, which also removes restart cost |
| Parallelism | Bounded per provider and hardware: remote OpenRouter requests respect provider quotas; local Ollama runs default to hardware-safe concurrency; SQLite per-run files |
| Play mode | Optional local CLI scripted/human interaction; no shared service is required |

If cost is prohibitive, reduce the number of models evaluated concurrently or conduct a declared pilot; do not silently cap/truncate an agent run or treat an agent-side stop as successful completion.

---

## 4. Roadmap

Engineering sequencing (milestones, tasks, dependencies, acceptance tests) is in [18-programming-todo-plan.md](18-programming-todo-plan.md); implementation decisions are in [17-implementation-spec.md](17-implementation-spec.md).

### Planned benchmark
Full intended scope (crops, livestock, bees), 4-phase days (time blocks, world ticks every phase), one 365-day official leaderboard run per model on a shared secret season seed, multi-day work orders, daily yield-quality integral, an end-of-year save state, a tool-only hosted evaluation harness, and an AI leaderboard (no scripted floor). The open-source simulation supports public demo runs and continuation into later years. A human-play dashboard is desirable follow-up work, not a blocker for the AI benchmark.

### Follow-up work
- Human-play dashboard and separate human leaderboard.
- Tool/UX polish from observed model failure patterns (careful: never patch difficulty for specific models).
- Case-study blog series (per-model day-by-day breakdowns).

### Hard Mode (structural difficulty, not coefficient tweaks)
Full candidate list, sizing, dependencies and promotion criteria live in [16-hard-mode-and-advanced-concepts.md](16-hard-mode-and-advanced-concepts.md). Headline items:
- **Extended campaigns beyond the selected evaluation horizon:** examine compounding policies, long-lived investments, succession and terminal value; multi-year rollover, persistent soil, basic rotation, equipment wear and debt obligations remain core capabilities.
- **Multi-parcel logistics:** yards farther apart, route scheduling.
- **Water rights / regulation expansion:** permits, nitrate caps (more document reasoning).
- **Options & basis trading** in markets; margin portfolio view.
- **Succession/land auction events**, competitor NPC farms bidding for leases and *also booking contractor combine capacity* (sharper scarcity).

### Multi-agent & society
- **Multi-agent delegation:** a "manager" model supervising worker-role sub-agents (restricted tools) — orchestration tests.
- **Competitive mode:** N farms share one market/elevators/labor pool/contractor pool — arena ladder.

### Cross-cutting
- Replay UI with model transcription (public).
- "Beat the AI" tournaments with seasonal resets.
- Regional expansion (dryland West with water rights; tropical) as *separate config boards*, same engine.

---

## 5. Open Questions Backlog (living list)

| # | Question | Default if unresolved |
|---|---|---|
| 1 | Starter herd: 60 layers included? | Yes — teaches the per-tick feed clock early |
| 2 | Rounds/phase: 6 confirmed? | Proposed 5/4/4 + 3 reflection (16/day max), adaptive sleep/wake and quiet-pass (03 §2, §5); revisit after first 3-model pilot using observed p95 rounds per phase on non-quiet days and measured tokens per layer (03 §6.4) |
| 3 | Winter wheat (harvests next year): include as an option-value lesson? | Include and carry the standing crop through Day 365; value it conservatively at initial scoring and preserve it in the save state |
| 4 | Hiring wage-bid mechanic | Include (small) |
| 5 | Lease terms: fixed multi-year vs annual | Annual auto-renew |
| 6 | Official leaderboard runs per model | N runs (default 5, odd) on the season seed set; median by terminal NAV; failed runs scored at stop point; no restarts. N frozen after the pilot |
| 7 | Insurance: county-level trigger simplification acceptable? | County-level in the current design; evaluate field-level fidelity as a later extension |
| 8 | Should forecasts extend to 14d with low confidence? | Keep 7d hard cap |
| 9 | Livestock product sales: processor-default confirmed? | Yes, cold-storage premium path as upgrade |
| 10 | Used-equipment market: bid-ask or fixed sellback? | Fixed depreciation-price sellback in the current design; auction may be considered later |
| 11 | Overnight work continuation: free (fatigue only) or explicit automation rule? | Explicit `set_automation` rule in Evening (tests fail-safe design) |
| 12 | Feed auto-feeder: covers all species or confinement-only? | Confinement poultry/pigs; ruminants need manual or bunk-check tasks |
| 13 | `roll/mulch/pick_stones` as separate tools vs `till_field` mode params? | Separate tools (clearer observation surface, distinct work-order costs) — implemented default |
| 14 | Alfalfa harvest: single `harvest_field` cut vs full cut/ted/rake/bale chain? | Single cut → hay tons in the current design; multi-step chain may be considered later |
| 15 | Straw: auto-collected grain byproduct vs explicit `bale_straw` order? | Explicit order (baler binding + time tradeoffs are the lesson) |
| 16 | Replant/insurance covered-crop list per plan | Published per insurance plan SKU (13 §2a cross-check) |
| 17 | Backend memory/context cap or truncation? | No benchmark-imposed token budget or silent truncation. The selected model/runtime context window is the limit; discover and record it where possible. Daily prompts use the complete structured memory state plus compact relevant context; full history is retrieved on demand; context overflow is recorded explicitly |
| 18 | Income tax: simple year-end charge or out of scope? | Include a simple charge; document the formula (08 §6) |
| 19 | Livestock water as a full tracked input? | Yes — water reserve/quality/freezing (05 §3) |
| 20 | Grain tank + unloading in the planned system? | Yes — otherwise harvest logistics is not simulated (07 §4) |
| 21 | Daylight and night-work restrictions in the planned system? | Yes — phased by operation and lights; no free 9-hour Night shift (01) |
| 22 | Live-animal auction/direct channel in the planned system? | Yes, alongside processor; commission/shrink/transport (05 §6, 07 §5) |
| 23 | Equipment buy/lease/sell in the planned system? | Yes — capital allocation is otherwise rhetorical (09 §3) |
| 24 | Source/seed publication and execution boundary? | Open-source simulation; operator-held season seed and credentials; official agents access only the published tool interface |
| 25 | Statistical protocol and run count? | N runs per model (default 5, odd) on a committed season seed set; median run by terminal NAV with min/max; failed runs scored at stop point; N frozen after pilot cost/variance evidence |
| 26 | Soil test uncertainty vs. exact `get_soil_report`? | Free coarse estimate + paid lab test (04 §2) |
| 27 | Weekend/holiday service calendar? | Track weekday; publish service hours; no Sunday elevator assumption (01, 10 §4) |
| 28 | Field-shape/obstacle data per parcel? | Yes — cheap realism, big effect on work-order time (04 §5) |
| 29 | Root crops (potatoes, sugar beets), barley, cotton in the planned system? | Potatoes, sugar beets and barley **included** (13 §2) with full data and specialist equipment; cotton excluded on climate grounds at 42°N, with rice/sugarcane/vegetables/vineyard |
| 30 | `dry_run` preview on mutating tools? | Yes — observable estimates only, costs a round (03 §1) |
| 31 | Paid advisory source (`get_advice`) and its error rate? | Include; published accuracy per source so over-trust/under-trust is measurable (03 §4) |
| 32 | Household draw amount and treatment in margin vs. cash-flow tests? | Fixed published monthly draw; excluded from operating margin, included in cash/bankruptcy tests (08 §6) |
| 33 | Spatially patchy storms/hail per field? | Yes — per-field draws with distance correlation (10 §4) |
| 34 | Conditional/deferred-start work orders ("plant F2 when soil ≥10 °C")? | Not in the current design beyond `set_automation` Night rules; revisit after pilots |
| 35 | Counterparty reputation scope | Light planned system scores for landlord/supplier/buyer/labour/regulator (08 §6); no negotiation mini-game |
| 36 | Fixed 365-day calendar, no Feb 29 | Yes (01) |
| 37 | Which future-extension data-model hooks are useful now? | The ten fields in 16 §13 (fields only, no mechanics), subject to avoiding speculative complexity |
| 38 | Engine RNG: counter-based blake2b streams vs stateful PRNG | Counter-based (17 §4.4, D1) |
| 39 | Harness context policy | Fresh daily conversation with complete structured memory state and compact relevant briefing; full history is filterable/paginated on demand; use the model/runtime context window, discover it where possible and never silently truncate (03 §6, 17 §8) |
| 40 | Runtime and package manager | Resolved: use Bun with TypeScript, pinned runtime/tooling and committed `bun.lock` (17 §1) |
| 41 | Insurance fidelity | RP/YP/SCO with APH, final planting dates, prevented planting and notice clocks (08 §4); subsidy and premium figures to be verified against RMA (18 M2-14) |
| 42 | Tax fidelity | Cash-basis timing, estimated payments, prepay/deferral and Section 179 only; no full return (08 §6) |
| 43 | Crop-share leases | Included in the planned system alongside fixed cash and flex leases (08 §2) |
| 44 | Realities register governance | 19 is the master list; CI matrix `scripts/realities_matrix.ts` fails on empty cells (18 M8-11) |
| 45 | Ancillary income scope | Off-farm work, custom work and rentals are in the planned system with per-phase caps (08 §5) |
| 46 | Upkeep ledger fidelity | Deferral and debt model in the planned system (09 §10); chore-level hours are rolled into a reserve |
| 47 | Programme catalog breadth | Extended catalog (08 §5 A–F) in the planned system; all figures `estimate` until sourced |
| 48 | Lender covenants and borrowing base | Included in the planned system (08 §9); simplified ratio set and one lender profile per ruleset |
| 49 | Non-crop insurance portfolio | Included in the planned system (08 §4); cyber/fraud policy is event-only |
| 50 | Owner frailty/death | Excluded from standard runs (09 §1); optional `owner_frailty` scenario family only (08 §9.4) |
| 51 | Information network | Noisy sources and tagged rumours in the planned system (09 §12); rumours never change state |
| 52 | Wellbeing model | Fatigue, sleep debt, stress, health as coarse state with slip/injury effects (09 §11); no clinical modelling |
| 53 | Weather-paused orders | Auto-resume in priority→age→id order when trafficable and machine free; bindings persist; agent may pause/cancel/reprioritise (09 §2) |
| 54 | Contractor capacity | Hard 0% ceiling returns `CONTRACTOR_UNAVAILABLE`; rate capped at 2.5× base; cash cannot create capacity (09 §2) |
| 55 | Wet grain overload | Finite wet-bin capacity and safe-hours clock; exponential loss and `silo_heating` past it (07 §3) |
| 56 | Landlord notice | Tenant retains possession through the lease-year boundary; rights expire only when the lease ends (08 §2) |
| 57 | Programme force majeure | Zero-trafficability windows excuse missed deadlines only if reported within 15 days (08 §5) |
| 58 | Insurance vs. hedging | Indemnity ignores marketing positions; a no-risk-free-profit sweep test guards calibration (08 §4) |
| 59 | Bee treatment with supers | Blocked by `LABEL_VIOLATION`; `force=true` condemns lot and hits standing (06 §1) |
| 60 | Paused-order carry-over | Orders persist across days; operator released nightly, machine held 5 days, re-validated before resume, auto-cancel at 21 days (09 §2) |
| 61 | Exploit defence | Engine constraints first; exploit-bot CI suite and plausibility monitor in 20; `null`/`cash_out` release-validation baselines (not leaderboard) |
| 62 | Scenario families | Defined in 21 as config bundles (probabilities and start position only; never rules or scoring); initial leaderboard uses `standard`; other families support internal calibration and optional separate research |
| 63 | Diagnostics | Preserve recorded events and decisions as post-run analysis data; optional summaries are post-run only and never affect NAV (22) |
| 64 | Document size policy | A doc over ~45 KB is split at a section boundary into a new numbered doc, leaving a stub heading with a pointer so existing `NN §N` references stay valid. 08 §4–5 (insurance, programmes) is the first candidate |
| 65 | Context policy | Fresh conversation per day with the complete structured memory state, compact current-state briefing and current-day transcript; discover/record model context windows where available, never silently truncate (03 §6, 17 §8) |
| 66 | Units | GDD in °C-days; engine stores SI, displays US-customary for USDA/Iowa State continuity; seeds metered in real agronomic units (13 §2c), fs25 litres are provenance only |
| 67 | Failed calls | Free of game cost, use rounds; third identical failing call in a phase is locked with `LIMIT_REACHED` (03 §5) |
| 68 | Docs lint | Cross-references, calendar day pairs, counts and task IDs are checked by CI (18 M11-09) |
| 69 | Evaluation protocol | 365-day horizon; N runs per model on a committed operator-held season seed set (default 5, frozen after pilot); no restarts or resumes; provider failures and interrupted runs are scored at the stop point (23 §2a) |
| 70 | Ranking | Order completed/bankrupt runs by terminal farm net worth; exact ties share rank; display agent and provider failures as visible failed outcomes (23 §2b) |
| 71 | Run attestation | Per-model, per-run archive with manifest/checksum verification; only operator-run entries are ranked; third-party bundles shown unverified (23 §3) |
| 72 | Publication gate | Pass fairness, artifact integrity, scoring, calibration, exploit, and tool-boundary checks V1–V9 before publishing a season (23 §5) |
| 73 | Errata | Score-affecting bugs and exploits require preserved prior evidence, documented corrections, and new runs under corrected rules where needed (23 §6) |

---

## 6. Farming-Year Acceptance Checklist (planned system scope)

Acceptance list for the engine. Each row must have a tool, a phase path, a time/cost charge and a documented mechanic. **Rule:** if a row has no legal tool in at least one interactive phase (or a documented Night automation), it is a P0 gap, not a nice-to-have. CI's *action-completeness* test (12 §6a) walks this list.

### Pre-season / winter
- [ ] Review finances, ledger, obligations, credit rating, counterparty standing
- [ ] Soil sample, read lab results, plan N program / NMP
- [ ] Buy/lease land; review lease terms and notice dates
- [ ] Buy/lease/repair equipment; order implements/headers; check power compatibility
- [ ] Hire/retain labour; set wages; certify workers; schedule time off
- [ ] Buy seed (test germination), fertilizer, chemical, feed, bedding, fuel, parts
- [ ] Forward-buy inputs; review crop insurance and deadlines
- [ ] Apply to grants/programs; read documents; consult an advisor
- [ ] Maintain/repair structures, tile, fence, waterers
- [ ] Plan rotation, cover crops, forage inventory
- [ ] Hedge/contract future production; review storage
- [ ] **By Day 15 (Mar 15):** choose insurance plan, coverage, unit structure; verify approved yield; confirm lease installments and notices
- [ ] Choose hybrid/variety RM, traits, seed treatment; order before sell-out; check germination
- [ ] FSA enrolment (ARC/PLC election); update base-acre and farm-number records
- [ ] Write the marketing plan and record it in the KB
- [ ] Review road restrictions and delivery lead times for the thaw period
- [ ] Safety plan: briefings, PPE, bin-entry protocol, emergency plan; applicator licence valid
- [ ] Review programme windows (cost-share ranking dates, CRP, state cover-crop pool, FSA credit options); read documents; check stacking
- [ ] Review all insurance policies against replacement values; renew or add endorsements (custom work, new bin, new machine)
- [ ] Prepare the lender package (balance sheet, projection incl. rent and household draw, insurance proof); check covenants
- [ ] Review the information sources: book the agronomist/vet/lawyer; attend winter workshops and certifications
- [ ] Check seed licence terms, stewardship/refuge, IP/non-GMO cleanout plan, and seed-order cancellation date
- [ ] Review the owner's and workers' schedule: rest days, training, leave, onboarding plan for seasonal hires
- [ ] Decide on ancillary income: off-farm hours, custom work, rentals; check peak-season conflicts
- [ ] Review upkeep ledger and winter overhaul list; clear deferred debt before peak
- [ ] Livestock: record livestock and bee counts for disaster-programme evidence; set vet relationship and feed directives
- [ ] Tillage / no-till / strip-till; manage residue
- [ ] Apply lime, P/K, manure; incorporate
- [ ] Plant with correct population/depth/seed SKU; calibrate planter
- [ ] Roll/cultivate/weed; scout emergence; replant decision
- [ ] Pre- and post-emergent herbicide under wind/PHI/trait rules
- [ ] Side-dress N; irrigate if equipped
- [ ] Scout pests/weeds/disease; decide economic threshold
- [ ] Feed/water livestock; move pasture; vaccinate; breed; shear
- [ ] Manage hives: feed, inspect, treat mites, place for pollination
- [ ] Monitor frost/heat and use automations
- [ ] File acreage / insurance reports before deadlines

### Summer
- [ ] Irrigate, scout, spray, cultivate
- [ ] Harvest hay/silage in dry windows; bale straw
- [ ] Manage heat stress, flies, parasites, water, wildlife
- [ ] Pregnancy checks; calving/lambing assistance
- [ ] Collect/sell eggs, milk, wool, honey
- [ ] Book contractor / schedule harvest logistics
- [ ] Repair/service machines, trucks, dryers before harvest
- [ ] Market: roll hedges, price offers, storage decisions

### Fall
- [ ] Harvest: combine, unload, haul, dry, store
- [ ] Test grain moisture/quality; manage mycotoxin/dockage
- [ ] Bale straw; mulch residue; tillage; cover crop
- [ ] Sell/hold/contract grain; deliver obligations
- [ ] Sell livestock / send to processor; buy replacements
- [ ] Soil test; lime; manure; drainage repair
- [ ] Winterize water, barns, equipment, fuel
- [ ] Review insurance claims, grants, taxes, obligations
- [ ] Update memory state (`plans`, `commitments`) with next-year plan

### Winter
- [ ] Feed hay/silage; water; monitor cold stress
- [ ] Maintain/overhaul equipment; buy/lease next year's kit
- [ ] Hire next season's labour; negotiate leases
- [ ] Analyze year; plan rotation and crop mix
- [ ] Hedge/contract; manage debt and credit
- [ ] Repair fences/tile/structures
- [ ] Order inputs early; review program applications
- [ ] Livestock/bee disaster programme applications by Day 336 (Jan 30); PRF/forage insurance sales closing by Day 276 (Dec 1)
- [ ] Year-end: tax records, depreciation, cost allocation; clean up the upkeep ledger; lease conversations
- [ ] At each year boundary, roll forward recurring obligations while preserving persistent farm, soil, asset, herd, finance, contract, reputation, and Knowledge Base state
- [ ] Run annual rollover fixtures across at least two consecutive crop years, including lease renewal/termination, calendar events, taxes, crop rotation, and long-lived assets
- [ ] At each year boundary, roll forward recurring obligations while preserving persistent farm, soil, asset, herd, finance, contract, reputation, and Knowledge Base state
- [ ] Run annual rollover fixtures across at least two consecutive crop years, including lease renewal/termination, calendar events, taxes, crop rotation, and long-lived assets

---

## 7. Deliberately Deferred or Excluded (stated, not forgotten)

- Exchange-traded options and structured/collar products (futures hedging, basis, HTA, minimum-price and deferred-pay contracts and crop-share leases **are** in the planned system; see 07 §2–3, 08 §2).
- Multi-year soil/rotation effects are part of the intended system when a multi-year horizon is selected; exact persistence and rollover rules need acceptance tests across consecutive years.
- Processing/value-added enterprises (mill, dairy plant, butcher), organic certification (multi-year transition), direct-to-consumer food-safety/HACCP.
- Variable-rate precision ag, yield monitors, satellite imagery, drones.
- Multi-agent human crews, unions, immigration/visa modelling.
- Climate regime change, multi-region trade, international logistics.
- Detailed machine kinematics, tire models, 3D geometry — text/data abstraction is enough.
- Climate-infeasible crops at 42°N (cotton, rice, sugarcane), table-vegetable and vineyard/perennial classes, and a conditional/deferred-start order system (open question 34).

---

## 8. Definition of Done for Planning Stage

- [x] Game loop, world model, protocol, system docs, scoring, architecture, catalogs, lifecycle/roadmap written.
- [x] Renamed to **FarmBench**; forestry removed; phases corrected to time-block + per-tick resolution; multi-day work orders; daily yield integral; year-scale bookkeeping; contractor scarcity.
- [x] fs25 realism pass: field-prep ladder, weed stages, stone load, feed tables, elevator dockage/silo-heat, regulatory traps (NMP, standstill, premises-ID).
- [x] Full fs25 datasets extracted to `15-fs25-reference-data.md` (crops: yield/price/seeds/sow/harvest; animals: happy-path anchors; feed chain; production chains; quality/regulatory rules) + catalogs enriched (13 §2b economics, 13 §3b livestock baselines).
- [x] Published rate & cost schedule pass: provisional dollar figures consolidated in 13 §rate schedule (vet/chicks/semen, maintenance/breakdown, fuel tank, electricity, storage/dryer, insurance/loan, bee costs, contractor penalty, depreciation); wage bands (09 §1); fixed-cost cadence table (08 §2).
- [x] Tool-catalog gap closure: `weed_field`, `roll_field`, `mulch_field`, `pick_stones`, `bale_straw` added to 03; WorkOrder operation enum expanded (02 §8); weed/weed-implements/forage-cutter rows in 13 §4; straw loop wired (04 → 05 → 13); forward-contract shortfall penalty quantified (07).
- [x] Gap-analysis pass: action-surface audit, phase operating budget, winter/daylight, grain logistics, livestock water/manure/marketing, labour hours, NAV completeness, anti-overfitting (folded into 01–13; the standalone audit doc was retired).
- [x] Realism addenda: owner-operator worker, household draw, macro rates/index coupling, compliance filings, counterparty standing, seed quality/population/traits, spatially patchy weather, wildlife/fire/theft events, `dry_run`, `get_advice`, fixed 365-day calendar, root crops + barley in the planned system (13 §2).
- [x] Internal stakeholder read-through and action/catalogue consistency review completed; this is the design-team sign-off, not external domain-expert validation.
- [x] **Action-completeness review:** checklist rows were crosswalked to tools/mechanics; livestock water control and explicit worker scheduling were added. Executable verification remains a CI gate when implementation exists.
- [ ] **Capacity/queue prototype:** prove phase budgets, task queues and work-order bindings can be simulated without double-booking.
- [ ] **Winter dry-run:** run a Noop/survivalist driver through Dec–Feb and confirm the farm has meaningful, non-dead winter decisions.
- [ ] **Harvest-logistics dry-run:** prove a combine + truck cycle can complete without teleporting grain.
- [x] Internal catalog review: scalar tuning values use explicit point estimates; fixed FS25 values remain point values and genuine physical/operating windows remain ranges. Source and uncertainty notes are retained where estimates are provisional.
- [ ] External agronomy, livestock, finance and machinery review; record reviewer scope/findings before the first official season.
- [ ] Then: begin engine skeleton per 12 §10 implementation order. Capacity/queue, winter and harvest-logistics prototypes are implementation-stage gates, not planning-document sign-offs.

---

*End of planning set — return to [index](README.md).*
