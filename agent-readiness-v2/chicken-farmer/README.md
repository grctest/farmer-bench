# Agent readiness re-analysis (v2) — the chicken farmer (layers / broilers)

This folder re-audits whether an AI agent running **only** a layer and/or broiler enterprise can run a coherent 365-day season through FarmBench's public tool surface. It is a genuine re-derivation against the current code, not a copy of the stale v1 audit in `agent-readiness/chicken-farmer/`. Every claim below was checked against `lat.md/`, the root `README.md`, `agent-readiness/implementation-status.md`, `CHANGELOG.md`, the current source, and fixed-seed (`seed: '1'`) dispatcher probes.

## Scope

- **In scope:** the four-phase / 365-day clock, work-order and capacity constraints where they touch poultry, the public tool registry/dispatcher, acquisition of chicks/layers/broilers and feed, housing, `manage_poultry`, daily care, health/withdrawal, egg accrual and lighting/molt, egg / spent-hen / meat-chicken sale paths, and NAV.
- **Out of scope:** cows, bees, orchards, greenhouse, grain production except buying feed, large-machinery tech trees, the farmer's home life, and succession. Owner fatigue counts only as an operational capacity constraint.

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), then `agent-readiness/implementation-status.md` and `CHANGELOG.md`.
2. Adopted an agent's perspective: fresh `createRun({ seed: '1' })`, `createSession`, tool calls through `invokeTool` (no live model provider), advancing three interactive phases plus `end_day` per simulated day.
3. Re-derived every v1 finding from current source; traced each stage for **exposed / reachable / functional** status; ran targeted probes for orientation, acquisition, setup/hatchery, daily care, health/withdrawal, production, sale, and a full 365-day layer-only profit run at two flock sizes.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`. Probe results are reported as observations, not as citations.

## Bottom line (FRESH — v2)

The poultry seam is now **registered, schema-complete, reachable on owner-only farms, and settles real money**. Most v1 blockers were fixed across seven passes. A solo chicken farmer can, on seed 1: discover the tools, buy birds and feed, register a cycle, hatch chicks at Night with no worker, place/raise/light/egg-collect, treat with a real withdrawal gate, sell eggs, convert culls to catalog-priced lots, and send birds to processing at correct per-head prices. The dangerous v1 exploits (cull-cow processor payout, withdrawal bypass, egg→spent-hen relabeling, genetics-cap crash, duplicate-notice crash) are closed.

**What still breaks NOW:**

- **The production model is still wrong.** `advanceLayerProgramNight` multiplies the *stored* egg pool nightly (`src/farmbench/engine/poultry.ts:421-424`), so a 14 h / 96 %-shell flock loses ~4 % of its accumulated eggs every night. Pullets also accrue adult egg output throughout the 126-day `rearing` window because the livestock tick ignores `poultryCycle` phase (`src/farmbench/engine/livestock-tick.ts:697-732`). Both were reproduced on seed 1 (findings CF-9, CF-10).
- **No legitimate poultry-only year turns a positive NAV on seed 1.** A correct 365-day layer-only driver ended at **−4,416,598¢** with 350 head and **−932,396¢** with 1,500 head (opening NAV 27,486,000¢). The reference driver loses ~$50k/yr on all seeds; no profitability floor exists (`agent-readiness/implementation-status.md:182`). This is a fixed-cost/calibration decision, not an agent-skill gap (CF-15).
- **Three plumbing/discoverability seams remain:** poultry capacity ignores housing structures (CF-11); observation/profit levers still do not name the poultry seam and `HerdObservation` omits egg/cycle fields (CF-12); calibrated livestock baselines are re-exported but not used by the live tick (CF-13).

Verdict: the narrow chicken strategy is **end-to-end operable** but **not yet a proven profitable, correctly-modelled playable path**. The remaining failures are production-model and economic-calibration issues plus discoverability drift — not missing tools or crashing wiring.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CF-1 | Critical | FIXED | Provider fallback schemas now merge common handler keys (`speciesId`, `head`, `inventoryLotId`, `quantityKg`, `product`, `headCount`); verified in `exportToolSchemas()`. |
| CF-2 | Critical | FIXED | `runNightDomainPasses` runs hatchery/layer/predation/etc. on owner-only farms; seed-1 batch hatched with no hired worker. |
| CF-3 | Critical | FIXED | `send_to_processing` computes per-head payout × `headCount`; layers priced at `spent-hens`; cull-cow exploit removed. |
| CF-4 | Critical | FIXED | `send_to_processing` enforces withdrawal and sale gates; treated birds return `WITHDRAWAL_BLOCKED`. |
| CF-5 | High | FIXED* | `DAILY_COLLECT_PRODUCTS` guard blocks egg→spent-hen relabeling; residual per-product-pool seam noted (not exploitable for poultry). |
| CF-6 | High | FIXED | `process_livestock` mints catalog-priced `spent-hens` / `meat-chicken` lots that `sell_product` settles. |
| CF-7 | High | FIXED | `GENETICS_LEDGER_CAP = 400` matches the invariant; buying 1,000 head no longer crashes the next tick. |
| CF-8 | High | FIXED | `uniqueNoticeId` used for rationed input ETA notices; two same-day orders no longer crash. |
| CF-9 | High | STILL OPEN | Lay multiplier decays the stored egg pool nightly (100→80 in 5 nights on seed 1). |
| CF-10 | High | STILL OPEN | Pullets lay during `rearing`; placed chicks raised daily egg accrual before day 126. |
| CF-11 | Medium | STILL OPEN | Poultry capacity uses hard-coded species caps, never `checkHousingCapacity`. |
| CF-12 | Medium | STILL OPEN (partial) | No poultry profit lever; `HerdObservation` hides egg/cycle state; `poultryAlerts` only names placement; tool-catalog doc omits poultry groups. |
| CF-13 | Medium | STILL OPEN | Calibrated livestock baselines are re-exported but not wired into live poultry/broiler ticks. |
| CF-14 | Medium | FIXED | Prompt now states reflection→`end_day` and round budgets; thin text arg cheat-sheet remains but schemas cover it. |
| CF-15 | Medium (NEW) | STILL OPEN | No profitable poultry-only year on seed 1; fixed-cost/yield calibration unresolved. |
| CF-16 | Low (NEW) | STILL OPEN | `send_to_processing` ignores `processorDeliverySlots`; unlimited head per call. |
| CF-17 | Low (NEW) | STILL OPEN | Egg shell quality never reaches `sell_product` pricing; the lighting/molt program is cosmetic at settlement. |

`FIXED*` = the exploitable behavior is closed; a non-exploitable underlying seam remains (see [findings-and-fixes.md](findings-and-fixes.md#cf-5--high--collect-shared-product-units-fixed-exploit-per-product-seam-partial)).

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — `get_herd_status`, care-due reasons, `get_profit_levers`, observation alerts, poultry seam discovery |
| [stage-2-acquisition.md](stage-2-acquisition.md) | Acquisition — `buy_livestock`, `order_input`, housing capacity |
| [stage-3-setup.md](stage-3-setup.md) | Setup — `manage_poultry register/set_eggs/place/light/molt/status`, Night hatchery |
| [stage-4-daily-care.md](stage-4-daily-care.md) | Daily care — feed/water/collect, species chores, predation, bedding |
| [stage-5-health-and-breeding.md](stage-5-health-and-breeding.md) | Health and breeding — vaccination/treatment, withdrawal, processing gates, shop/herd work |
| [stage-6-production.md](stage-6-production.md) | Production — pullet-to-lay, photoperiod/molt, shell quality, egg units |
| [stage-7-harvest-and-sale.md](stage-7-harvest-and-sale.md) | Harvest and sale — `sell_product` aliases, `process_livestock`, processor slots, settlement |
| [stage-8-profit.md](stage-8-profit.md) | Profit — 365-day NAV/cash result on fixed seeds |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1 status + evidence, exact file/symbol fixes |

## Severity legend

- **Critical** — makes a documented core action unusable, crashes the run, or mis-settles money.
- **High** — blocks a competent agent from running a correct/profitable poultry year, or corrupts a core production mechanic.
- **Medium** — a survivable gap: dead/undocumented surface, drift between intent and code, or unresolved calibration.
- **Low** — minor contract/documentation drift with little practical impact on a poultry season.
- **Status FIXED** — verified against current source and, where relevant, a seed-1 probe. **STILL OPEN** — reproduced or confirmed present in current code. **n/a** — a v1 finding that no longer applies to this narrow scenario.
