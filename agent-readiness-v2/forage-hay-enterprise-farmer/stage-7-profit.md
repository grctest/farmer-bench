# Stage 7 — Profit

Question: does a fixed-seed 365-day forage year pay back seed, cutting, baling and storage spoilage?

## Intended behavior (design intent / baseline expectation)

`README.md:3-7` states the shipped 365-day reference result is not reliably profitable across fixed seeds and that FarmBench is not yet a proven-playable benchmark. `lat.md/validity-evidence.md#Baselines` records that the regenerated reference is unprofitable on all three seeds after the machinery-NAV exploit fix, and that `scripts/check-reference-year.ts` verifies committed values but "does not yet enforce a profitability floor because the shipped economics do not clear one on all fixed seeds." `lat.md/scoring.md#NAV and outcomes` defines the terminal NAV basis. Scope here is narrower: the forage enterprise should at least be able to generate revenue from hay and consume its costs.

## What works now (verified on seed 1)

- Seed cost posts correctly: `plant_field alfalfa` succeeded and posted seed cost through the work-order path.
- With the S2 night-pass fix, a cut now cures and may be baled into a provenance + `hay` inventory lot (diagnostic probes, since S1/S4 block the public path). A 40-acre alfalfa bale is roughly 5×10⁵ kg at ~17¢/kg — a large notional inventory value.
- Forage is now discoverable as a profit lever (`get_profit_levers`) and arguments are expressible (`lat.md/enterprise-economics.md`, `lat.md/tool-domains.md#Schema fallbacks`).

## What is broken or missing now (current source)

- **The loop cannot reach settlement:** S1 blocks activation, S4 fails the WO after a successful cut, and S3 leaves no sale/feed path for the minted `hay` lot. With unpatched code the outcome is identical to v1: no hay revenue and no home-feed consumption. With diagnostic patches, the bale only sits in inventory as NAV — it cannot be sold or eaten (stage 6). The fixed-year run cannot pay back even the seed cost through forage activity.

| Cost / benefit | Reality on public tool surface (current) |
|---|---|
| Seed (plant_field alfalfa) | posts (works) |
| Cutting/baling work | Blocked — `NO_CAPABLE_EQUIPMENT` (S1) |
| Curing | Works — owner-only night pass now runs `advanceForageNight` (S2 FIXED) |
| Storage cost (barn = 0¢/kg) | charged at bale, but bale unreachable via public tools |
| Spoilage | quality-only haircut; zero kg/value loss (S5) |
| Lab test | 4,500¢ charged; result now arrives, but changes no price (S6 partial fix) |
| Hay revenue | Zero — no sale tool accepts `hay` (S3) |
| Home-feed value | Zero — 60 layers do not consume hay; `mix_tmr` cannot take it |

- **N2 (new, High): no profitability floor and no forage-specific validity scenario.** `agent-readiness/implementation-status.md#Remaining work that needs external data or a design decision` item 1 records that the reference still loses ~$50k/yr and that no profitability floor was added because the seeds do not clear one; `lat.md/validity-evidence.md#Baselines` confirms all three seeds are unprofitable. There is no golden/reference check that drives a forage-only year, mints a hay lot, sells/consumes it and asserts profit ≥ 0 for a fixed seed. Without a settlement path (S3) such a check could not pass.
- Root causes summarized: (1) no machine capability for forage WOs (S1); (2) no hay sale or feed-consumption tool (S3); (3) duplicate settlement marks forage orders `failed` (S4); (4) spoilage, lab quality and head-day budget are uncalibrated or inert (S5/S6/S9); (5) establishment/cut calibration decouples yield from husbandry (S7/S8). Notably, v1's cause (2) — `advanceForageNight` unreachable on owner-only farms — is now **fixed** and is no longer a profit blocker.

## What would make a profitable forage year possible

- Fix S1 + S3 first (make the loop physically reachable and the product settle), then S4/S5/S6 (clean order lifecycle, real spoilage, quality-priced labs), then S7–S9 (calibration and discoverability).
- Calibrate a dry cure window, make storage choice carry real monthly quantity loss, feed lab RFV into a quality premium, and base the cover number on real kg/head/day.
- Add a `scripts/check-reference-year.ts` analogue that drives a forage-only year and asserts hay lots are created, sold/consumed and profit ≥ 0 for a fixed seed, plus a profitability floor once defensible external economics are available.

## Citations

- `README.md:3-7` (published 365-day reference is evidence, not a profitability claim)
- `lat.md/validity-evidence.md#Baselines` → `src/farmbench/validity/baselines.ts#runOperatorBaselines`
- `lat.md/scoring.md#NAV and outcomes` → `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `lat.md/crops.md#Forage enterprise`, `lat.md/marketing-channels.md#Direct channels`
