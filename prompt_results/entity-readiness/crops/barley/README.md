# Audit: Barley (spring type) (`barley`) entity readiness — re-run against current source

**Overall verdict: Partially functional.** Technical support: **Partially functional** — the malting/feed loop is live (N-driven protein, DON rejection, grade-aware sale), but a 3 °C calibrated spring-grain gate conflicts with the published 4 °C contract and straw byproduct revenue posts at harvest. Economic result: **Not verifiable** — no fixed-seed dispatcher probe; 95 bu/ac × 450¢/bu and the malting premium are references, not realised profit.

## Auditor persona and evidence boundary

- Seed `farmbench-entity-audit-barley`, ruleset `standard`, opening scenario `standard`, horizon 365 days. `runtime-probed: NOT RUN` (no operator authorization for a public-dispatcher probe); no `bun test`, full check chain or live model provider.
- Source-first: every claim re-derived from current `src/farmbench/**` and the permitted non-test `lat.md/` implementation-map docs; `plans/` and `deferred/` excluded as current status.
- Labels: **source-verified**, **committed-artifact** (prior folder + design docs), **historical** (stale prompt text), **runtime-probed: NOT RUN**.

## Entity facts (source-verified)

- `CROP_IDS` includes `barley`; catalog `barley.json`: `Barley (spring type)`, GDD 4/28 °C, 1,100 °C-days, 90 lb/ac seed, 0.85 stand, 265 L/ha fs25 reference, Mar 20–Apr 25 window (opt Mar 25–Apr 10), Jul 5–Aug 10 harvest, 95 bu/ac ceiling, 450¢/bu feed bid, 80 lb N/ac, flags `stubble_crop`/`storage_sensitive`/`straw_yielding`.
- Handling profile: 16–20% field moisture, 12.5–13% ideal, 12–13% safe, 15% severe gate, 48 lb/bu test weight.
- `malting_barley` programme resolves in `SPECIALTY_PROGRAMME_TERMS`; `maltingBarleyQuality` accepts 9–12.5% protein, ≤13.5% moisture, ≥95% germination, ≥0.75 quality and rejects Fusarium/DON; `barleyProteinPctFromNitrogen` lives in `crop-nutrients.ts:127`.
- Final planting day 125; `FINAL_PLANTING_VOID_FACTOR = 0.7`; mulch bonus includes barley.

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Fully functional | stage-01-identity-catalog-discovery.md |
| 2 | Site and soil — best and worst ground | Fully functional | stage-02-site-and-soil.md |
| 3 | Nutrition — good and bad | Fully functional | stage-03-nutrition.md |
| 4 | Weather and climate | Fully functional | stage-04-weather-and-climate.md |
| 5 | Management practices | Fully functional | stage-05-management-practices.md |
| 6 | Planting calendar | Partially functional | stage-06-planting-calendar.md |
| 7 | Growth and monitoring | Fully functional | stage-07-growth-and-monitoring.md |
| 8 | Harvest timing | Fully functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and grading | Fully functional | stage-09-harvest-execution-grading.md |
| 10 | Sale economics by grade | Fully functional | stage-10-sale-economics.md |
| 11 | Storage, rot and price | Fully functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants, repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Current findings (4)

- **F-BAR-01 (Low)** — prompt cites `barleyProteinPctFromNitrogen` in `crop-quality.ts`; live owner is `crop-nutrients.ts`.
- **F-BAR-02 (Medium)** — calibrated spring-grain soil gate 3 °C vs published 4 °C.
- **F-BAR-03 (Low)** — 11.5–13.5% vs 9–12.5% malting-band discrepancy remains out of scope (`plans/` excluded).
- **F-BAR-04 (High)** — straw byproduct posts `other_income` at harvest.

## Now-fixed items (not counted)

- N-driven protein is live and observed: `crop-nutrients.ts#barleyProteinPctFromNitrogen`, `crop-quality.ts#maltingBarleyQuality`, field-status protein projection at `observability.ts:639`.
- 48 lb/bu profile, `malting_barley` programme, stubble/straw/mulch flags and Fusarium/DON rejection are live (source-verified).
- `advanceStoredCropQuality`, dryer/aeration/mycotoxin chain and 15% severe-moisture gate persist on the lot (source-verified).

See `findings-and-fixes.md` for fixes/regressions and `verification.md` for the evidence boundary.
