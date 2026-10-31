# 14 — Lifecycle Tests, Validation & Roadmap

**Scope of this doc:** internal rule-based **lifecycle drivers** (no tokens, no leaderboard rows), the validation/balance program that makes the benchmark trustworthy, and the post-v1 roadmap (Hard Mode, seasons, multiplayer).

---

## 1. Lifecycle-Test Drivers (not leaderboard baselines)

**Decision:** FarmBench does **not** publish a scripted "floor" the AI must beat (00-overview). The leaderboard ranks AI models against each other. Rule-based drivers exist solely as **operator-side engineering tools**:

- Exercise the full 365-day loop across every subsystem **without spending tokens**.
- Regression-test that every subsystem reaches end-of-year without deadlock, NaNs, or broken state on all golden seeds.
- Calibrate seed fairness and event distributions before freezing a config.

| Driver | Behavior | Engineering purpose |
|---|---|---|
| `noop_loop` | Only `end_phase`/`end_day` forever | Proves pure upkeep drag, auto-overdraft, and bankruptcy paths fire correctly; establishes the "cost of doing nothing" NAV curve |
| `survivalist` | Simple conservative schedule: lease land, corn/soy mix, standard inputs, insurance on, fixed maintenance intervals, sells harvest at scheduled windows | Touches **every** subsystem end-to-end (plant→grow→work orders→harvest→sell→finance→labor→livestock light) at zero token cost — the main lifecycle regression suite |
| `greedy_leveraged` | Buys max land early, no insurance, minimal maintenance | Intended to bankrupt on most stress seeds — proves the risk/reward structure isn't flat |
| `oracle_partial` | Same as `survivalist` but given future weather/price | Defines the "value of prophecy" ceiling for blog/methodology content ("how much is foreknowledge worth?") |

**Never on the leaderboard, never cited as "the AI scored X% above the script."** They appear only in dev docs, CI logs, and the methodology's reproducibility appendix ("lifecycle drivers confirm the engine completes 365 days on seeds …").

---

## 2. Validation & Trust Program

### A. Determinism tests (CI, every PR)

1. Golden-seed hash chain test (12 §6): identical checkpoints for fixed seeds.
2. Cross-platform check: Linux CI vs. macOS dev — same hashes (watch float iteration order; canonical ordering).
3. Hidden-seed mode test: API responses/logs contain no seed material.

### B. Statistical fairness tests (pre-release, 200-seed sweeps × lifecycle drivers)

| Check | Requirement |
|---|---|
| No dominant seed | `survivalist` NAV distribution across seeds not degenerate (e.g., median within a sane band; bankruptcy only on shock seeds) |
| Event equity | Severe-event count per run: mean 3–4, no eval-pool seed with 0 *or* >8 |
| Season bias | Hidden eval pool: weather/market distributions match climatological targets |
| Risk exists | `greedy_leveraged` bankrupts on a majority of stress seeds (proves the world can kill you) |
| Inaction loses | `noop_loop` NAV strictly below `survivalist` median on all seeds (doing nothing is never optimal) |
| Oracle ceiling | `oracle_partial` beats `survivalist` by a bounded margin — quantifies how much of the score is *prediction* vs. *management* (blog content) |

### C. Agent-side robustness tests (harness)

- **Invalid-call flood:** schema changes never crash engine; errors always structured.
- **Stall handling:** agent that never calls `end_phase` → timeout progression; pure infinite loops logged as aborted (model-behavior case, public note like FoodTruck's Gemini exclusion).
- **JSON sanitization policy:** format may be repaired; decisions never modified; **published note required** on leaderboard if sanitization was needed.

### D. Reproducibility audit (quarterly)

Replay published runs from artifacts (12 §7) → hash verify → spot-check leaderboard numbers vs. artifacts.

### E. Contamination watch

- Eval seed list kept out of all repos/releases (operator secret).
- Seasonal seed rotation; methodology documents the rotation schedule without values.
- Watch transcripts for models oddly quoting internals.

---

## 3. Cost & Throughput Budget (operator planning)

| Item | Estimate |
|---|---|
| Engine time per run | Minutes (365×4 ticks trivial for CPU) — negligible; lifecycle drivers run 200-seed sweeps in CI overnight |
| Token cost per run | Dominated by agent: ~1,095 sessions × (5–50K tok/day) ≈ 6–50M tokens/run |
| 5 runs × N models | Budget model-by-model (public API-$ receipts, FoodTruck policy) |
| Parallelism | Fully parallel across runs; SQLite per-run file |
| Play UI | Human runs unbounded, same container |

Mitigations if costs balloon: reflection-round cap, phase-compression "Budget Mode" (labeled separately), 3-run provisional rows upgraded to 5 later.

---

## 4. Roadmap

### v1.0 — Standard Mode (this planning set)
Full scope (crops, livestock, bees), 4-phase days (time blocks, world ticks every phase), 365 days, multi-day work orders, daily yield-quality integral, 5×median protocol, open code/hidden seeds, play harness, AI-vs-AI leaderboard (no scripted floor).

### v1.x — quick iterations
- Human leaderboard launch (once ≥N human runs collected — FoodTruck precedent).
- Tool/UX polish from observed model failure patterns (careful: never patch difficulty for specific models).
- Case-study blog series (per-model day-by-day breakdowns).

### v2 — Hard Mode (structural difficulty, not coefficient tweaks)
- **Two crop years (730 days):** true rotation, year-2 soil degradation, equipment lifecycle, debt cycles.
- **Multi-parcel logistics:** yards farther apart, route scheduling.
- **Water rights / regulation expansion:** permits, nitrate caps (more document reasoning).
- **Options & basis trading** in markets; margin portfolio view.
- **Succession/land auction events**, competitor NPC farms bidding for leases and *also booking contractor combine capacity* (sharper scarcity).

### v3 — Multi-agent & society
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
| 2 | Rounds/phase: 6 confirmed? | 6, revisited after first 3-model pilot cost read |
| 3 | Winter wheat (harvests next year): include as option-value lesson? | Include, clearly marked "harvests outside this run" |
| 4 | Hiring wage-bid mechanic | Include (small) |
| 5 | Lease terms: fixed multi-year vs annual | Annual auto-renew |
| 6 | Eval seed pool size / rotation cadence | 20+ seeds, rotate per leaderboard season (quarterly) |
| 7 | Insurance: county-level trigger simplification acceptable? | Yes for v1; field-level in Hard Mode |
| 8 | Should forecasts extend to 14d with low confidence? | Keep 7d hard cap |
| 9 | Livestock product sales: processor-default confirmed? | Yes, cold-storage premium path as upgrade |
| 10 | Used-equipment market: bid-ask or fixed sellback? | Fixed depreciation-price sellback in v1; auction in Hard Mode |
| 11 | Overnight work continuation: free (fatigue only) or explicit automation rule? | Explicit `set_automation` rule in Evening (tests fail-safe design) |
| 12 | Feed auto-feeder: covers all species or confinement-only? | Confinement poultry/pigs; ruminants need manual or bunk-check tasks |
| 13 | `roll/mulch/pick_stones` as separate tools vs `till_field` mode params? | Separate tools (clearer observation surface, distinct work-order costs) — implemented default |
| 14 | Alfalfa harvest: single `harvest_field` cut vs full cut/ted/rake/bale chain? | Single cut → hay tons in v1; multi-step chain Hard Mode |
| 15 | Straw: auto-collected grain byproduct vs explicit `bale_straw` order? | Explicit order (baler binding + time tradeoffs are the lesson) |
| 16 | Replant/insurance covered-crop list per plan | Published per insurance plan SKU (13 §2a cross-check) |

---

## 6. Definition of Done for Planning Stage

- [x] Game loop, world model, protocol, system docs, scoring, architecture, catalogs, lifecycle/roadmap written.
- [x] Renamed to **FarmBench**; forestry removed; phases corrected to time-block + per-tick resolution; multi-day work orders; daily yield integral; year-scale bookkeeping; contractor scarcity.
- [x] fs25 realism pass: field-prep ladder, weed stages, stone load, feed tables, elevator dockage/silo-heat, regulatory traps (NMP, standstill, premises-ID).
- [x] Full fs25 datasets extracted to `15-fs25-reference-data.md` (crops: yield/price/seeds/sow/harvest; animals: happy-path anchors; feed chain; production chains; quality/regulatory rules) + catalogs enriched (13 §2b economics, 13 §3b livestock baselines).
- [x] Published rate & cost schedule pass: provisional dollar figures consolidated in 13 §rate schedule (vet/chicks/semen, maintenance/breakdown, fuel tank, electricity, storage/dryer, insurance/loan, bee costs, contractor penalty, depreciation); wage bands (09 §1); fixed-cost cadence table (08 §2).
- [x] Tool-catalog gap closure: `weed_field`, `roll_field`, `mulch_field`, `pick_stones`, `bale_straw` added to 03; WorkOrder operation enum expanded (02 §8); weed/weed-implements/forage-cutter rows in 13 §4; straw loop wired (04 → 05 → 13); forward-contract shortfall penalty quantified (07).
- [ ] Stakeholder read-through of all docs; resolve Open Questions Backlog defaults (§5).
- [ ] Sign-off that catalogs' flavor numbers "feel right" (spot-check against real USDA-ish ranges).
- [ ] Then: begin engine skeleton per 12 §10 implementation order.

---

*End of planning set — return to [index](README.md).*
