# Dairy cow (`dairy_cow`) — entity readiness audit

Standalone, source-first audit of one entity: the `dairy_cow` livestock animal ("Dairy cow") in FarmBench. Scope is the cow and only the systems it directly depends on (TMR feed, freestall/parlor/bulk-tank facilities, milk buyer, hired labour, manure outlet). Forage/grain, bees, orchard, greenhouse, other livestock, processing lines and owner life are out of scope except as cow inputs.

## Audit posture and evidence basis

- **Method**: source-first. Findings were formed from current `src/farmbench/**` before consulting prior audits; `lat.md/*.md` (non-test), root `README.md` and `CHANGELOG.md` were read for design intent only. Prior audit folders were **not** consulted for status.
- **Runtime**: **not re-probed.** No dispatcher probe, `bun test`, full check chain, or live provider was run (not authorized). Every claim below is `source-verified`, `committed-artifact`, or `historical`; none is `runtime-probed`. No runtime success is claimed.
- **Seed / ruleset / opening / horizon**: no seed was executed. All source-derived arithmetic uses the documented 365-day horizon, four phases/day (1460 ticks), default `standard` ruleset with `herd` livestock detail, and the canonical standard opening. Committed reference figures (README lines 3–5, 48) report seed 3 profitable and seeds 1–2 unprofitable for the **scripted crop-and-layer** driver — that is a `committed-artifact`, not dairy-cow proof.
- **Labelling**: each material claim in the stage docs carries an evidence class. “Source-derived arithmetic can prove an impossibility; it cannot prove a dispatcher path succeeds.”

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Acquisition, housing/cap enforcement, parlor gating, Wood-curve lactation, mastitis/SCC/tank physics, dry-off at 245, component/SCC settlement, unified sale gates, cull/manure/colostrum paths and invariants are live and source-verified. Several advertised capabilities are dead or partial: genetic merit never affects yield; daily chores do not bind labour or charge wages; a positive antibiotic screen is never set; the dairy-specific 14-day HPAI milk hold is an unwired constant; TMR omissions do not cut health; milk grade is not persisted on the lot.
- **Economic viability: Not verifiable for this entity.** No dairy-specific fixed-seed 365-day driver or reference NAV exists. The published profitable/unprofitable reference is for a crop-and-layer script and is seed-dependent (`committed-artifact`). One seed or generic reference profitability cannot establish cow profitability.

## Findings summary (ranked detail in `findings-and-fixes.md`)

| Severity | Count | IDs |
|---|---:|---|
| Critical | 0 | — |
| High | 4 | DC-01, DC-02, DC-03, DC-04 |
| Medium | 6 | DC-05, DC-06, DC-07, DC-09, DC-12, DC-13 |
| Low | 3 | DC-08, DC-10, DC-11 |

## Documents

| Stage | Document |
|---|---|
| 1 Identity, catalog, acquisition | `stage-01-identity-catalog-acquisition.md` |
| 2 Housing and siting | `stage-02-housing-siting.md` |
| 3 Ration and nutrition | `stage-03-ration-nutrition.md` |
| 4 Weather and thermal | `stage-04-weather-thermal.md` |
| 5 Health and biosecurity | `stage-05-health-biosecurity.md` |
| 6 Breeding and lifecycle | `stage-06-breeding-lifecycle.md` |
| 7 Daily chores | `stage-07-daily-chores.md` |
| 8 Products and quality grading | `stage-08-products-quality-grading.md` |
| 9 Sale and cull | `stage-09-sale-cull.md` |
| 10 Byproducts and manure | `stage-10-byproducts-manure.md` |
| 11 Death, disposal, disease failure | `stage-11-death-disposal-failure.md` |
| 12 Profit, invariants, repeatability | `stage-12-profit-invariants-repeatability.md` |
| Ranked fixes and regressions | `findings-and-fixes.md` |
| Method, gates, verification | `verification.md` |
