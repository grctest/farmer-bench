# Agent readiness (v3) — the greenhouse / protected high-value crop farmer

A fresh, source-grounded audit of whether an AI agent can play FarmBench as a **protected-cultivation specialist**: build greenhouse/nursery structures, raise transplants, grow high-value catalog crops under cover, scout sticky cards, release beneficials, harvest, run a wash/pack/cool/grade line, and sell through direct or specialty channels. This is a genuine v3 re-derivation against the current checkout, not a copy of `agent-readiness/` or `agent-readiness-v2/`. Every claim below was re-checked against current `lat.md/`, the root `README.md`, current source, and fixed-seed (`seed: '1'`) public-dispatcher probes.

## Scope

- **In scope:** the four-phase / 365-day clock, work orders and capacity where they touch protected crops, the public tool registry/dispatcher, structure and postharvest-line capital/NAV, greenhouse climate energy and humidity, transplants, planting and tending under cover, harvest, wash/pack/cool/grade, and direct/specialty sale plus NAV/profit.
- **Out of scope:** livestock, bees, broad-acre grain marketing, standalone value-added factories, the farmer's home life, and succession — except where they supply capital or inputs to the protected enterprise.

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with focus on `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/precision-agronomy.md`, `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/weather.md`, `lat.md/tool-catalog.md`, and `lat.md/agent-readiness.md`.
2. Read the v1 (`agent-readiness/greenhouse-specialty-crop-farmer/`) and v2 (`agent-readiness-v2/greenhouse-specialty-crop-farmer/`) folders for context only; all findings were re-derived from current code.
3. Adopted the persona: `createRun({ seed: '1' })` → `createSession` → `invokeTool` → `end_phase`/`end_day`, for orientation, capital/climate, scouting/beneficials, transplants, frost gates, postharvest processing, and direct sale. Where capital gated a mechanic, a balanced ledger posting was injected in the probe only to isolate mechanics from affordability. No live model provider was invoked.
4. Traced every stage for **exposed / reachable / functional** (real state mutation and settlement, not a no-op or notice-only result), and verified every named engine function, registry entry, work-order gate, observation, invariant, and dispatcher path against current source.
5. Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`; line numbers were verified against this checkout. Probe outputs are reported as observations, not citations.

## Bottom line (FRESH — v3)

The protected-cultivation strategy is now **operationally complete end-to-end through sale**. All four v1 critical blockers and the v2 critical postharvest dead-end are fixed and verified: a cropped protected field no longer crashes the tick, the owner-only night loop advances climate/energy, specialist root-crop harvesters are accepted, and `processHarvestLot` now mints a real sellable graded lot. Direct/CSA sale now settles the graded lot's value. The protected tools are also discoverable to text-only providers again.

**What still breaks now:**

- **No fixed-seed year pays back (High, still open by design).** Structures are priced per whole-field acre and recorded at 50% resale NAV; $100k opening cash cannot buy the $240k greenhouse on the only 40-acre field, and the reference scripted year is 0/3 profitable (seed 1 `profitCents: -5634594`). This needs external economics calibration, not a tool fix.
- **Under-cover planting/harvest is still blocked by open-field frost logic (Medium, still open).** Probe: `plant_field potato` on a greenhouse-protected field returned `FROST_RISK` at −1.8 °C despite the structure's 4 °C buffer.
- **Information/observability residuals (Medium/Low, still open):** sticky-card counts are pure `imagery` noise with no hidden under-cover pressure and no scouting fee; beneficials still use a blind max efficacy that ignores target pests; `Observation` has no structured protected/postharvest/transplant view; transplant batches have no use-by window; greenhouse energy is double-charged and `degreeHours` is dead.
- **Two new residuals:** the `process_harvest_lot` tool does not return the minted graded lot id (only the engine does), and a single processed lot (970 kg) exceeds a direct channel's 600 kg daily capacity.
- **Documentation drift (Low):** several `lat.md` paragraphs still describe the pre-fix owner-only night bug, the dead postharvest lot, and a profitable reference seed. This audit may not edit `lat.md/`.

Verdict: the narrow protected-cultivation loop is **reachable, crash-free, and saleable on seed 1**, but it is **not yet a profitable playable path**; the remaining hard limits are economics calibration (G5) and open-field frost gating of protected work (G9).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| G1 | Critical | FIXED | Protected-yield factor no longer throws on the next tick; dual `[0,1]` clamp in `agronomy.ts:885`. |
| G2 | Critical | FIXED | `processHarvestLot` mints a real sellable `*-GRADED` lot; seed-1 probe sold 600 kg via `sell_direct`. |
| G3 | Critical | FIXED | Owner-only night loop advances climate/energy; probe humidity 70→80, degreeHours 0→24. |
| G4 | Critical | FIXED | Specialist potato/beet lifters accepted by the activation fallback gate. |
| G5 | High | STILL OPEN | Per-acre structure pricing + 50% resale NAV; opening cash cannot fund one; 0/3 profitable seeds. |
| G6 | High | FIXED | `sell_direct` now uses `settledLotPriceCents`; grade `A` recognized; probe paid above market quote. |
| G7 | Medium | FIXED | `greenhouseDiseaseFactor` now reaches `fieldPestQuality`; greenhouse beneficials call the paid, capped path. |
| G8 | Medium | PARTIAL | Scout now returns the count, but it is pure noise with no hidden pressure, no fee, and an undocumented 3-day cooldown. |
| G9 | Medium | STILL OPEN | Frost buffer reaches only `frostKillFactor`, not the planting/harvest frost gates (probe reproduced). |
| G10 | Medium | STILL OPEN | `beneficialFieldFactor` uses max efficacy and ignores target pests; `scout_field` omits it. |
| G11 | Medium | PARTIAL | Protected levers now in `opportunities`, but no structured protected/greenhouse/postharvest/transplant observation views. |
| G12 | Low | PARTIAL | Establishment bonus is now consumed and cleared; batches still have no use-by window. |
| G13 | Low | STILL OPEN | Pre-loop cash check, double nightly energy charge, `degreeHours` never consumed or reset. |
| G14 | Low | STILL OPEN | Dead pest functions; protected invariants split across modules. |
| G15 | Medium | FIXED | Text prompt now curates protected tools into the visible slice; probe confirms all eight appear. |
| G16 | Low | STILL OPEN | `lat.md` prose drift on the night fix, postharvest fix, and reference-year profitability. |
| G17 | Medium (NEW) | NEW / OPEN | `process_harvest_lot` tool omits the engine-minted graded `lotId` from its result data. |
| G18 | Low (NEW) | NEW / OPEN | One processed lot (970 kg) exceeds a direct channel's 600 kg/day capacity; needs multi-day or multi-channel selling. |

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | `get_protected_structure_status`, `manage_greenhouse status`, `get_field_status`, climate history, observation/alerts, tool discovery. |
| [stage-2-capital-and-setup.md](stage-2-capital-and-setup.md) | `build_protected_structure`, NAV/capital, climate enable and modes, nightly energy and humidity drift. |
| [stage-3-transplants.md](stage-3-transplants.md) | `raise_transplants` / `plant_transplants`, nursery gating, batch dating, capped establishment bonus. |
| [stage-4-planting-and-tending.md](stage-4-planting-and-tending.md) | `plant_field`, sticky-card scouting, beneficials, pest pressure, label/REI gates, frost gates. |
| [stage-5-harvest-and-postharvest.md](stage-5-harvest-and-postharvest.md) | `harvest_field`, `build_postharvest_line`, `process_harvest_lot`, capacity/grade/loss/energy, graded lot id. |
| [stage-6-sale-and-profit.md](stage-6-sale-and-profit.md) | Direct/CSA/food-hub and specialty sales, premium settlement, fixed-seed payback and NAV. |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1/v2 status, exact file/symbol-level fixes, new findings. |

## Severity legend

- **Critical** — crashes a run or makes a documented core action of this strategy unusable.
- **High** — blocks or badly misleads a competent agent, or makes the enterprise economically unreachable.
- **Medium** — a wired but inert mechanic, a missing decision input, a discoverability gap, or a survivable but suboptimal path.
- **Low** — a calibration, hygiene, dead-code, or documentation issue with limited operational impact.
- **FIXED** — reproduced in v1 and/or v2, re-verified against current code and (where possible) a fresh seed-1 probe.
- **PARTIAL** — the headline defect is resolved but a documented sub-item remains.
- **STILL OPEN** — re-derived from current source and still present.
- **NEW / OPEN** — surfaced by this v3 audit, not present in the v1/v2 finding sets.
