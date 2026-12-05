# 92 — Cut-flower farmer: audit index

**Verdict: Partially functional.** Technical support: **partially supported** (complete source trace for the with-cooler enterprise; discovery/enabling-tool and parity defects). Economic viability: **not verifiable** (runtime not re-probed; all flower prices provisional estimate/low).

- Prompt: `prompts/scenario-prompts/92-flower-farmer.md` (read in full incl. post-remediation notes). Evidence class: **source-verified** unless marked; runtime **not re-probed**, no seed executed. Horizon 365d; single ruleset (`README.md`).
- Docs read (§1): `README.md`, `CHANGELOG.md`, `lat.md/flowers.md` (full), focus set via grep/reads (`crops.md`, `crop-operations.md`, `catalog-domains.md`, `enterprise-economics.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `machinery-labor.md`, `weather.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `scheduler.md`, `invariants.md`, `scoring.md`, `state-seams.md`). `lat_locate` returned no matches (all queries), direct reads used.

## Post-remediation status (verified in current source — do not re-report as open)

- **AUD-01 resolved**: flower enterprise exists end-to-end — `FLOWER_CROP_IDS` (`catalog/schemas.ts:68`), crop JSON, seed/plug products, `flower-contract.ts`, `applyFlowerHarvestCompletion`, `florist_direct`/`flower_cull`.
- **AUD-02 resolved in current source** (prompt note says still open; source disagrees): `FLOWERING_HEAT_RULES.cut_flowers/sunflower_flowers` (`timing-curves.ts:682-695`), `floweringHeatGroup` flower branch (`crop-zones.ts:1490-1492`), agronomy increments `floweringHotDays` (`agronomy.ts:1741-1760`), grade consumes it (`flower-quality.ts:59-66`).
- FF-03 cull outlet, FF-04 cooler gate, AUD-03 `buyerStandingBlock` (sell_direct `market-channels.ts:427`), HI-04 transplant crops (`transplants.ts:50-65`) — all present source-verified.

## Stages

| # | Stage | Doc | Summary |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Partial — cooler need undiscoverable pre-harvest |
| 2 | Establishment | [02-establishment.md](02-establishment.md) | Pass (source) — seed/plug/plant wired |
| 3 | Bloom & tending | [03-bloom-tending.md](03-bloom-tending.md) | Pass (source) — heat/pest/quality live |
| 4 | First cut | [04-first-cut.md](04-first-cut.md) | Partial — mints bunch lot, cooler-gated queue |
| 5 | Repeat cuts | [05-repeat-cuts.md](05-repeat-cuts.md) | Partial — reset/regrowth live, annual-reset loophole |
| 6 | Grading & cooling | [06-grading-cooling.md](06-grading-cooling.md) | Partial — bench + decay live, enabling tool wrong |
| 7 | Florist sale | [07-florist-sale.md](07-florist-sale.md) | Partial — parity gaps vs specialty path |
| 8 | Profit & repeatability | [08-profit-repeatability.md](08-profit-repeatability.md) | Partial — budget excludes owner labour; econ unverified |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Methods/limitations: [verification.md](verification.md). Writes confined to this folder; no source/tests/catalogs/`lat.md/` modified; no shell/tests/providers run.
