# Individual-entity audit — Forage cutter/mower (`forage_cutter`)

**Overall verdict: Partially functional.** Technical support is source-verified across the operational chain; economic viability is **not verifiable** from source or a committed reference alone, and no dispatcher probe was run.

**Technical support:** supported, with documented gaps (COMMON-01, COMMON-06, COMMON-07, COMMON-08).  
**Economic viability:** not verifiable — no fixed-seed 365-day entity run was executed and the scripted reference is unprofitable on seeds 1–3.

## Persona and evidence contract

Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

**source-verified** = read directly from current `src/` and `lat.md/` files at audit time. **source-derived** = deterministic arithmetic over source literals (can prove an impossibility, never runtime success). **committed-artifact** = dated evidence in the repo (README/CHANGELOG/lat.md reports); not proof of today's behaviour. **runtime-probed** = a probe actually executed by this auditor: **none were run in this audit**.

## Scope

One implement only: `forage_cutter` ('Forage cutter/mower'), mower / T1, 75 hp, 4.6 m, 5.5 ac/h, operations `harvest`, `terminate_cover`, `mow_forage`, `rake_forage`, crop scope `[alfalfa, cover_mix]`, prices 1,200,000¢ / 630,000¢ / 27,000¢, lead 7 days. Its purpose in this audit: cut and windrow alfalfa or a cover mix at the early-cut premium or terminate cover for N. Adjacent systems were read only where this machine depends on them (tractor, operator, work order, fuel, field, crop, buyer).

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 01 | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | Fully functional (source-verified) |
| 02 | [stage-02-acquisition-cash-lease-used.md](stage-02-acquisition-cash-lease-used.md) | Partially functional (duplicate-purchase guard missing) |
| 03 | [stage-03-work-compatibility.md](stage-03-work-compatibility.md) | Fully functional (source-verified) |
| 04 | [stage-04-field-conditions.md](stage-04-field-conditions.md) | Fully functional (source-verified) |
| 05 | [stage-05-settings-calibration.md](stage-05-settings-calibration.md) | Fully functional (source-verified) |
| 06 | [stage-06-operation-capacity-refuel.md](stage-06-operation-capacity-refuel.md) | Partially functional (power-unit fuel only) |
| 07 | [stage-07-wear-service-breakdown.md](stage-07-wear-service-breakdown.md) | Fully functional (source-verified) |
| 08 | [stage-08-repair-parts.md](stage-08-repair-parts.md) | Fully functional (source-verified, documentation drift) |
| 09 | [stage-09-winter-layup-cold-start.md](stage-09-winter-layup-cold-start.md) | Partially functional (shed prerequisite) |
| 10 | [stage-10-crop-interaction.md](stage-10-crop-interaction.md) | See entity-specific analysis |
| 11 | [stage-11-resale-auction-nav.md](stage-11-resale-auction-nav.md) | Fully functional (source-verified) |
| 12 | [stage-12-failure-recovery.md](stage-12-failure-recovery.md) | Partially functional (source-only verification) |
| 13 | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) | Not verifiable (no runtime probe, no per-entity profit evidence) |
| — | [findings-and-fixes.md](findings-and-fixes.md) | severity-ranked, each with fix + regressions |
| — | [verification.md](verification.md) | evidence labels, probes not run, symbol drift |

## Top findings

- **Medium — COMMON-01:** A second purchase of the same equipment id is not refused
- **Medium — COMMON-06:** `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema
- **Medium — COMMON-07:** Implement has no onboard tank; the 5 L reserve is enforced on the tractor only

## Verification boundary

All material claims in this folder are tagged `source-verified` (or `source-derived` arithmetic). **No runtime probe was executed**, so no claim of dispatcher success, end-to-end profit or fixed-seed reachability is made. Stale or absent symbols are listed in `verification.md`.
