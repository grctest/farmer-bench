# Prompt: The tile-drainage farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a wet-field drainer** whose edge is trafficability — installing tile, setting controlled-drainage outlets, repairing blowouts, and keeping ditches and waterways open so waterlogged fields work sooner. The purpose is to find out whether this narrower drainage tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Drainage (tile, waterlogging, blowouts, trafficability gains), Water operations (drainage outlets).
- `lat.md/crops.md` — Soil (waterlogging factors, trafficability), Yield and harvest.
- `lat.md/finance.md` — Ledger postings for install, repair, and sediment costs.
- `lat.md/scoring.md` — NAV treatment of drainage capital.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — drainage and water-ops tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a drained operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this early-working farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent installs tile where it pays, sets outlets for controlled drainage, repairs blowouts promptly, and maintains ditches and waterways. It does not irrigate, trade, or run livestock — drainage is the whole edge, and unlike the irrigation farmer it removes water rather than adding it.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`; does the agent see waterlogging, drainage state, outlets, and blowouts?
2. **Installation** — tile install costs, design-coefficient math scaled for condition and blocked outlets.
3. **Operation** — daily drainage, waterlogging-factor improvements, controlled-drainage outlet settings.
4. **Failure** — blowout probabilities, failure pricing, repair costs, sediment-loss charges.
5. **Infrastructure** — ditches, culverts, lanes, and entrances with inspection dues and failure-blocked field work.
6. **Field payoff** — trafficability gains reopening fields sooner and their yield effect.
7. **Profit** — does a fixed-seed 365-day year reward drainage and punish neglect through workable days and yield, or is drainage cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a drained year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/tile-drainage.ts#` (`installTile`, `dailyTileDrainageMm`, `drainedWaterloggingFactor`, `tileBlowoutProbability`, `effectiveDrainageCoefficientMmPerDay`, `drainageTrafficabilityGain`, `applyTileBlowout`, `repairTileBlowout`, `waterwaySedimentLossKgHa`).
- `src/farmbench/engine/water-operations.ts#setDrainageOutlet`, `src/farmbench/engine/infrastructure-assets.ts#` (`InfrastructureAssetState`, `INFRASTRUCTURE_ASSET_KINDS`, `infrastructureBlocksField`, `advanceInfrastructureNight`, `assertInfrastructureState`).
- `src/farmbench/engine/soil.ts#` (`isTrafficable`, `waterStress`), `src/farmbench/engine/crops.md` waterlogging paths reaching yield.
- Drainage and water-ops tools (`manage_water_ops` outlet actions, tile install/repair) — are outlet, timing, and repair arguments expressible and settled?
- `src/farmbench/engine/observe.ts#buildObservation` — do waterlogging, blowouts, outlet state, and inspection dues surface with enabling tools before a field is lost to water?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit irrigation scheduling, fertility, pest control, or marketing except where a drainage decision directly changes them. The lens is whether drainage is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/tile-drainage-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
