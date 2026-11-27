# FarmBench individual-entity audit: `cover_mix` (Cover crop mixes — crimson clover / rye / radish)

Standalone, source-first audit of one crop entity against the prompt at `plan-prompt/crops-15-cover-mix.md`. Scope is the `cover_mix` life cycle and the systems it directly depends on: catalog identity and seed, soil/weather, the interseeding/grazing/termination seams, the 38 lb/ac N credit, the +2% rotation quality / -0.05 weed-pressure carryover, the 5,000¢/ac soil-service credit, residue handling, and the following crop. Livestock, bees, orchard, greenhouse, processing and other crops are out of scope except where cover mixes touch them (grazing seam, following crop).

## Audit configuration (recorded, not executed)

| Item | Value |
|---|---|
| Entity | `cover_mix` / `Cover crop mixes (crimson clover / rye / radish)` |
| Seed | 3 (fixed seed recorded; seed-1 profitability not assumed representative) |
| Ruleset | `standard` (leaderboard default; `realism_v1` zoned seams noted where relevant) |
| Opening scenario | shipped default opening farm (fertile limed loam, starting fleet) |
| Horizon | 365 days / 1460 ticks, four phases |
| Persona goal | interseed rye 70 + crimson clover 16 + oilseed radish 7 lb/ac, terminate/graze in spring, bank 38 lb/ac N + +2% quality + -0.05 weed + 5,000¢/ac service into the next crop; never a saleable lot |
| Provider / dispatcher probes | **not authorized — runtime not re-probed** |
| Evidence classes used | `source-verified`, `committed-artifact`, `historical`; **no `runtime-probed` success claims** |

Status is derived from current `src/` first; prior audits (`agent-readiness*/`, `code-quality*/`, sales/environmental) were not used to establish current status. All non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md` were read for intent; `plans/` and `deferred/` were not used for status. No source, test, catalog, config or `lat.md/` file was modified.

## Verdicts

- **Overall: Not functional.** The two headline economic seams are absent from the live code: the 5,000¢/ac soil-service credit is read and discarded, and the 38 lb/ac N credit cannot be delivered through any public termination tool. Two further carryover/interseeding seams are unwired.
- **Technical support: Not functional (source-verified).** Identity/catalog, soil and weather physics and generic stand advance exist, but the cover-mix-specific life cycle does not close: no interseeding tool accepts `cover_mix`, public termination credits zero N, rotation carryover never reaches `fieldHistory`, and no tool publishes biomass, N-credit potential or a termination deadline.
- **Economic viability: Not functional / Not verifiable.** No service credit posts to ledger or NAV and no sale exists by design; a source-only audit cannot demonstrate a profitable cover-mix season. No fixed-seed cover-mix NAV counterfactual was run, so no runtime profitability claim is made.

## Findings summary

Counts: **Critical 2 / High 4 / Medium 6 / Low 2**. See `findings-and-fixes.md` for IDs, exact file/symbol fixes and positive/negative regression scenarios.

Top findings: `CM-01` (5,000¢/ac soil-service credit read then discarded — no posting), `CM-02` (public termination credits zero N; the 38 lb/ac path is behind an `UNPRICED_CROP` rejection), `CM-03` (cover_mix never enters `fieldHistory`, so +2%/-0.05 carryover is dead), `CM-04` (`interseed_allowed` flag has no reader; no tool can interseed cover_mix), `CM-05` (no biomass/N-credit/termination-deadline observation).

## Documents

- `stage-1-identity-catalog-discovery.md` — catalog identity, 3 seed rows, 70/16/7 blend, 0/25/750 GDD, null price/yield, credit fields
- `stage-2-site-soil.md` — best/worst ground, soil/trafficability reads, rotation interval 0, carryover attribution
- `stage-3-nutrition.md` — 38 lb/ac N credit, uptake shapes, fixation, manure/setbacks
- `stage-4-weather-climate.md` — GDD base/upper, crusting, waterlogging, ET/Ky, frost/hail, forecast
- `stage-5-management-practices.md` — interseeding/grazing/termination seams, seedbed, residue retention
- `stage-6-planting-calendar.md` — Sep 1–Oct 5 window, soil-temp gate, final planting, replant
- `stage-7-growth-monitoring.md` — stand advance, stages, biomass, N-credit potential, next tool
- `stage-8-harvest-timing.md` — termination window, machine/operator binding, grazing alternative
- `stage-9-harvest-execution-quality.md` — no combine/grade/moisture, lot-mint guard, rollback
- `stage-10-sale-economics-by-grade.md` — unsellable by design, no-sale enforcement across outlets, service credit
- `stage-11-storage-spoilage-price.md` — no grain bin, residue decay, inapplicable grain spoilage helpers
- `stage-12-unsellable-failed-output.md` — no cash path, failure paths reduce credit rather than mint cash
- `stage-13-profit-invariants-repeatability.md` — 365-day reconciliation, NAV/invariants, guard paths, second season
- `findings-and-fixes.md` — ranked findings with exact fixes and positive/negative regression scenarios
- `verification.md` — method, evidence policy, coverage and what was/was not verified
