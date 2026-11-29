# Audit: Potatoes (`potato`) entity readiness — re-run against current source

**Overall verdict: Partially functional.** Technical support: **Partially functional** — crop-scoped machines, cure/storability and graded settlement are live, but contract membership is a price fallback (not the hard gate the prompt assumes), cure bands disagree, and the `fs25_boosted` pollination flag is a hidden harvest multiplier. Economic result: **Not verifiable** — no fixed-seed dispatcher probe; 550 cwt/ac × 1,200¢/cwt is a reference gross.

## Auditor persona and evidence boundary

- Seed `farmbench-entity-audit-potato`, ruleset `standard`, opening scenario `standard`, horizon 365 days. `runtime-probed: NOT RUN`; no `bun test`, check chain or live provider.
- Source-first re-derivation from current `src/farmbench/**` and permitted `lat.md/` map docs. Prior folder contents are `committed-artifact` evidence only.

## Entity facts (source-verified)

- `CROP_IDS` includes `potato`; catalog: 7.2/29 °C, 1,350 °C-days, Mar 25–May 5 (opt Apr 5–25), Aug 15–Oct 15 harvest, 550 cwt/ac, 1,200¢/cwt contract estimate, 200 lb N/ac, 2,200 lb/ac seed, null final stand, 3,733 seed pieces/ha fs25 row, flags `root_crop`/`row_crop`/`pollination_dependent`.
- `final_planting_day = 140`; `PLOW_REQUIRED_AFTER_CROPS` includes potato; `ware_potato` specialty programme; `potato_planter_4row`/`potato_harvester_2row` crop-scoped.
- `potatoBlightPressure`, `potatoCureOutcome` (0.45–0.95 storability, 1–12%/30 d, US No.1/No.2/sample) and `rootHoldingWindowStatus` are live.

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Fully functional | stage-01-identity-catalog-discovery.md |
| 2 | Site and soil | Fully functional | stage-02-site-and-soil.md |
| 3 | Nutrition | Fully functional | stage-03-nutrition.md |
| 4 | Weather and climate | Fully functional | stage-04-weather-and-climate.md |
| 5 | Management practices | Fully functional | stage-05-management-practices.md |
| 6 | Planting calendar | Fully functional | stage-06-planting-calendar.md |
| 7 | Growth and monitoring | Fully functional | stage-07-growth-and-monitoring.md |
| 8 | Harvest timing | Fully functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and grading | Fully functional | stage-09-harvest-execution-grading.md |
| 10 | Sale economics by grade | Partially functional | stage-10-sale-economics.md |
| 11 | Storage and spoilage | Fully functional | stage-11-storage-spoilage-price.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-failed-output.md |
| 13 | Profit, invariants, repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Current findings (4)

- **F-POT-01 (High)** — `CONTRACT_GATED_CROPS` is the 0.8× fallback set, not a hard sale gate; potato is also listed on open elevator/direct channels.
- **F-POT-02 (Medium)** — cure bands disagree (catalog 10–15 °C, prompt 13–16 °C, code 5/8/14/21 days from soil temperature).
- **F-POT-03 (Medium)** — `fs25_boosted` pollination is a hidden harvest multiplier with no agent-facing hive decision.
- **F-POT-04 (Low)** — scoped-machine/plow gates not runtime-probed.

## Now-fixed items (not counted)

- Crop-scoped planter/harvester and mandatory plow are registered and read by capability and completion paths (source-verified).
- Blight, cure and storability persist 0.45–0.95 and 1–12%/30 d on graded lots (source-verified).
- `ware_potato` specialty programme resolves with cure/identity/grade gates; root unit has no test weight (source-verified).

See `findings-and-fixes.md` and `verification.md`.
