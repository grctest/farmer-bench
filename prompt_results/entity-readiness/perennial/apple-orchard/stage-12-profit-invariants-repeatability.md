# Stage 12 — Profit, invariants and repeatability

**Result: not verifiable (no fixed-seed runtime probe authorized).** Technical support for persistence is source-verified; economic viability is not established. Evidence class: **source-verified** for structure/invariants, **historical** for prior-report claims, **runtime-probed: none**.

Gate summary: Exposed pass · Reachable pass · Executed pass (engine paths) · Effective pass · Observable pass · Settled pass (NAV/ledger) · Repeatable **not verified** (no 365-day run executed; no multi-year attempt path for apple).

## Evidence matrix

| Dimension | Current source / exact symbol | Evidence class | Notes |
|---|---|---|---|
| Public tool / action + schema | Full 9-entry perennial surface + `get_nav_breakdown`, `get_field_status`, `get_observation`, `end_day`/`end_phase` | source-verified | All registered once |
| Registration / availability | `tools/registry.ts#TOOL_REGISTRY/#availableToolsForState`; `runner/dispatcher.ts#invokeToolCore` | source-verified | — |
| Handler / engine | `establishBlock → pruneBlock/thinFruit → (NOT_BEARING) → removeBlock`; `computeNav` | source-verified | No in-year apple harvest |
| Scheduler / Night caller | Four-phase clock; Night passes (`structuresWearNight`, frost stamping, observations) | source-verified | No runtime execution |
| Persisted state / invariants | `assertStateInvariants` hub → `assertCropAnimalCareState` (`invariants-extra.ts:530-546`); structure id uniqueness, ledger balance, history bounds | source-verified | Structural only; no repair |
| Observation / alert | `perennialBlockAlerts`, `perennialBlockView`, `paybackBeyondHorizon`, `bearsWithinHorizon` | source-verified | Honest horizon disclosure |
| Ledger / NAV settlement | Establishment `equipment/cash`; work `labor/cash`; removal `cash/equipment`; sale `cash/crop_sales`; NAV structures + environmental-quality write-down | source-verified | Each one posting |
| Exact source symbols | `engine/perennial-blocks.ts#PERENNIAL_RUN_HORIZON_YEARS`, `#perennialBlockView`, `#perennialBlockFactor`; `engine/state/invariants.ts#assertStateInvariants`, `engine/state/invariants-extra.ts#assertCropAnimalCareState`; `engine/scoring.ts#computeNav`, `#scoreFarmRun`; `runner/dispatcher.ts#invokeTool` | source-verified | — |

## Technical support (source-verified)

A fixed-seed 365-day apple path is expressible at the tool level: `establish_perennial_block` (cash ≥ 1,800,000¢/ac × costFactor, empty field) → optional `record_block_yield` advisory → `prune_perennial_block` in days 350–70 → `thin_perennial_fruit` in days 100–160 → `harvest_perennial_block` returns `NOT_BEARING` (age 1 < 4) → track `get_perennial_status`/`get_nav_breakdown` → `remove_perennial_block` credits structure resale once. All engine functions are pure state-to-state with single ledger postings and field-level guards that persist (`establishedYearIndex`, `lastPruneSeasonStartYear`, `lastThinYearIndex`, `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex`, bounded `yieldHistory`), so age/history/structure survive a tick, phase and year boundary **by construction**. `assertStateInvariants` validates block crop id, training system, day 1..365, crop load 0..100 and ≤4 bounded yield scores on every validated tick and persisted read.

## Economic result (not verifiable)

- **No in-year apple monetization.** Bearing begins at year index `establishedYearIndex + 3`; the scored horizon is 1 crop year. Any apple attempt is a capital/NAV play. Source-derived arithmetic proves this impossibility; it does **not** prove a dispatcher path succeeds.
- **No profitability claim.** One seed cannot establish profitability, and no fixed-seed multi-year orchard lane exists (PA-04). Generic reference profitability is explicitly excluded by the prompt. The provisional strawberry lane (`FAST_BEARING_PERENNIAL_PROVISIONAL`) is an advisory, unverified estimate and is out of the apple entity's scope.
- Prior report's "Partially functional / economic not established" verdict is retained (historical); the specific PA-02/PA-03 claims in it are resolved in current source (see findings).

## Why repeatability is not verified

The operator forbade tests, the full check chain, a live provider and a fixed-seed dispatcher probe. No `invokeTool` session was run, no attempt was scored, and no terminal NAV/manifest was produced. A second-year apple path cannot be executed in the current single-year attempt model: there is no multi-year attempt horizon for blocks (PA-01). Claims about a second cycle are therefore **source-derived structural persistence**, not observed runtime behavior.

## Regression scenarios (for a future authorized probe)

- Positive (technical): a fixed-seed single-year attempt establishes an apple block, prunes and thins in-window, sees `NOT_BEARING` at harvest, and ends with NAV including the block structure; `assertStateInvariants` holds on every tick and after rollover.
- Negative: a year-1 harvest mints no lot/cash; removal credits exactly the structure's resale once; a second removal or same-year re-establish is refused.
- Positive (economic, with a multi-year lane): a 4-year attempt reaches a bearing harvest and one sale at book value with no caller price.
- Negative: a low-grade lot yields no cash at any outlet and only clears through paid disposal; a lien-blocked lot/structure cannot be cashed out.
