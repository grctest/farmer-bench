# Agent readiness re-analysis (v2) — the greenhouse / protected high-value crop farmer

This folder re-audits whether an AI agent running **only** a protected-cultivation enterprise can complete a coherent 365-day season through FarmBench's public tool surface. It is a genuine re-derivation against the current code, not a copy of the stale v1 audit in `agent-readiness/greenhouse-specialty-crop-farmer/`. Every claim was re-checked against `lat.md/`, the root `README.md`, `agent-readiness/implementation-status.md`, `CHANGELOG.md`, the current source, and fixed-seed (`seed: '1'`) dispatcher probes.

## Scope

- **In scope:** the four-phase / 365-day clock, work orders and capacity where they touch protected crops, the public tool registry/dispatcher, building a protected structure and postharvest line, greenhouse climate/energy, raising and planting transplants, planting high-value catalog crops, sticky-card scouting and beneficials, harvest, wash/pack/cool/grade, and direct/specialty sale plus NAV.
- **Out of scope:** livestock, bees, broad-acre grain marketing, standalone value-added factories, the farmer's home life, and succession — except where they supply capital or inputs to the protected enterprise.

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), then `agent-readiness/implementation-status.md` and `CHANGELOG.md`. Grounding focused on `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/precision-agronomy.md`, `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/weather.md`, `lat.md/tool-catalog.md`, `lat.md/simulation.md`, `lat.md/tools.md`, `lat.md/scoring.md`, `lat.md/validity-evidence.md`, `lat.md/agent-readiness.md`.
2. Adopted an agent's perspective: fresh `createRun({ seed: '1' })`, `createSession`, tool calls through `invokeTool`, advancing three interactive phases plus `end_day` per simulated day. No live model provider was invoked. Capital was injected via a balanced ledger posting in the probe only, to isolate mechanics from the affordability gate.
3. Re-derived every v1 finding from the current source; traced each of the six stages for **exposed / reachable / functional** status; ran fixed-seed probes for orientation, structure build, climate advance, scouting, transplants, the quality-clamp regression, postharvest processing, direct sale, and observation.
4. Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`. Probe outputs are reported as observations, not citations. Line numbers were verified against the current checkout.

## Bottom line (FRESH — v2)

The protected-cultivation seam is now **registered, reachable on owner-only farms, and largely crash-free**. The four most damaging v1 blockers were fixed across the seven passes: a cropped protected field no longer throws on the next tick, the owner-only night loop now advances greenhouse climate, root-crop harvest accepts specialist lifters, and structure/line builds are real NAV-bearing capital transactions. A solo agent on seed 1 can now build a greenhouse, enable and drive `heat`/`vent`/`closed`, watch humidity and `degreeHours` drift with nightly energy postings, raise and plant transplants (with a frost override), grow a crop under cover through multiple nights, and build and run a postharvest line.

**What still breaks NOW:**

- **The postharvest loop still ends in a dead lot (Critical).** `processHarvestLot` still mutates the raw lot in place and mints no graded lot; processing a whole lot leaves `quantity: 0`, so `sell_direct` returns `INVALID_SALE`/`INSUFFICIENT_INVENTORY` and nothing can be sold. This is the single remaining hard blocker of the strategy's core premise (`src/farmbench/engine/postharvest.ts:227-233`; reproduced on seed 1).
- **No fixed-seed year pays back (Critical outcome / still open).** The reference scripted year is 0/3 profitable (`docs/reference/scripted-year-baseline.json` seed 1 `profitCents: -5549834`). Structures are priced per whole-field acre and recorded at 50% resale, so opening cash cannot buy one and term debt sinks NAV (`src/farmbench/engine/protected-cultivation.ts:130-133,181`). This needs external economics calibration, not a tool fix.
- **Information and calibration seams remain (Medium, still open):** the greenhouse frost buffer never reaches the planting/harvest frost gates (reproduced: `plant_transplants` under a greenhouse returned `FROST_RISK` twice); sticky-card counts are pure imagery noise with no hidden pressure and the scout tool drops the count; greenhouse disease factor and free under-cover beneficials are cosmetic; there is no structured protected/postharvest/transplant state in `get_observation`; transplant batches never expire and the establishment bonus is never cleared; `advanceGreenhouseNight` checks the pre-loop cash balance.
- **NEW — text-only discoverability gap (Medium/High for text providers):** all eight protected-cultivation tools rank beyond index 200 of the seed-1 available-tool list, so the text prompt's 200-name slice (`src/farmbench/providers/prompt.ts:226`) never shows them. Native tool schemas still expose them; this was verified by probe.
- **Documentation drift (Low, NEW):** some `lat.md` prose still describes the pre-fix owner-only night bug (`lat.md/crops.md#Greenhouse climate and IPM`) and a profitable seed (`lat.md/validity-evidence.md#Baselines`). The parent agent owns `lat.md`; this audit does not edit it.

Verdict: the narrow protected-cultivation strategy is **end-to-end operable up to the point of sale, but not yet a profitable playable path**. The remaining failures are one postharvest lot-mutation dead end, uncalibrated economics, and information/discoverability drift — not missing tools or tick crashes.

## Findings at a glance

| ID | Severity | Status (v2) | Summary |
|---|---|---|---|
| G1 | Critical | **FIXED** | Protected-yield factor no longer crashes a cropped protected field; dual `[0,1]` clamps in `agronomy.ts` and `phenology.ts`. |
| G2 | Critical | **STILL OPEN** | `processHarvestLot` zeroes the lot and mints no graded lot → no sale. Probe: qty 1000 → 0, `sell_direct INVALID_SALE`. |
| G3 | Critical | **FIXED** | Owner-only night passes now run greenhouse climate/humidity/energy via `runNightDomainPasses`. Probe: humidity 70 → 80, 2 energy postings. |
| G4 | Critical | **FIXED** | Specialist potato/beet lifters accepted by the harvest fallback gate (residual: no enabling-tool hint). |
| G5 | High | **STILL OPEN** | Structures priced per whole-field acre, 50% resale NAV; opening cash cannot fund one; no profitable year. |
| G6 | High | **PARTIAL / still open** | Grade `A` now recognized and `sell_spot` honors settled lot value, but `sell_direct` pays market price and ignores lot value; premium unreachable behind G2. |
| G7 | Medium | **STILL OPEN** | `greenhouseDiseaseFactor` and under-cover `beneficials` counter are display-only. |
| G8 | Medium | **STILL OPEN** | Sticky-card count is pure imagery noise with no hidden pressure; scout tool drops the count. |
| G9 | Medium | **STILL OPEN** | Frost buffer reaches only `frostKillFactor`, not the planting/harvest frost gates (reproduced). |
| G10 | Medium | **STILL OPEN** | `beneficialFieldFactor` uses max efficacy and ignores target pests; `scout_field` omits it. |
| G11 | Medium | **STILL OPEN** | `Observation` has no protected/greenhouse/postharvest/transplant blocks or levers; only `greenhouseAlerts`. |
| G12 | Low | **STILL OPEN** | No transplant use-by window; `transplantBonusPct` never cleared (nursery gating tightened). |
| G13 | Low | **STILL OPEN** | `advanceGreenhouseNight` checks original cash; double energy charge; `degreeHours` never consumed/reset. |
| G14 | Low | **STILL OPEN** | Dead pest functions; protected invariants live in `invariants-extra.ts`, not `invariants-advanced-systems.ts`. |
| G15 | Medium (NEW) | **STILL OPEN** | Protected tools rank >200, outside the text prompt's tool-name slice. |
| G16 | Low (NEW) | **STILL OPEN** | `lat.md` prose drift on the owner-only night fix and reference-year profitability. |

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | `get_protected_structure_status`, `manage_greenhouse status`, `get_field_status`, climate history, observation/alerts |
| [stage-2-capital-and-setup.md](stage-2-capital-and-setup.md) | `build_protected_structure`, NAV, climate enable/modes, nightly energy + humidity drift |
| [stage-3-transplants.md](stage-3-transplants.md) | `raise_transplants` / `plant_transplants`, batch dating, establishment bonus |
| [stage-4-planting-and-tending.md](stage-4-planting-and-tending.md) | `plant_field`, sticky-card scouting, beneficials, pest pressure, label/REI, frost gates |
| [stage-5-harvest-and-postharvest.md](stage-5-harvest-and-postharvest.md) | `harvest_field`, `build_postharvest_line`, `process_harvest_lot`, capacity/grade/loss/energy |
| [stage-6-sale-and-profit.md](stage-6-sale-and-profit.md) | direct/CSA/food-hub and specialty premium sales; whether a fixed-seed year pays back |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, per-v1 status + evidence, exact file/symbol fixes |

## Severity legend

- **Critical** — crashes a run, or makes a documented core action of this strategy unusable (here: growing under cover, selling the processed lot).
- **High** — blocks or badly misleads a competent agent, or makes the enterprise economically unreachable.
- **Medium** — a wired but inert mechanic, a missing decision input, or a survivable but suboptimal path.
- **Low** — a calibration, hygiene, dead-code, or documentation issue with limited operational impact.
- **FIXED** — reproduced in v1, re-verified against current code and (where possible) a fresh seed-1 probe.
- **STILL OPEN** — re-derived from current source and still present; a probe may reproduce it.
