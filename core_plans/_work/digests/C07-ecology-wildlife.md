# Digest C07 - ecology-wildlife-beneficial-pests
Scope: 5 audits (vertebrate wildlife family: crow, deer, goose, rabbit, vole). Severity totals: C0 H10 M7 L27 I0.
Audits digested: crow, deer, goose, rabbit, vole

## Clusters
### K1. Scout charges and claims activation when nothing was recorded (5 High; 5 findings across 5 audits)
- Root cause: `recordWildlifeObservation` deliberately no-ops (returns the unchanged state) for an all-zero draw on an unseamed field, but the `scout_wildlife` handler always posts the scouting fee and returns `seamActive: true`, `damageModelActivated: true`. Cash leaves with no state change, and a later `get_wildlife_status` reports `seamActive: false`, contradicting the scout result. Source-verified; runtime not re-probed.
- Modules/files: `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` (804-812); `src/farmbench/tools/registry/wildlife.ts` (47-59, 66-110).
- Representative findings: `entity-readiness/wildlife/crow#WLD-crow-H1` - Scout charges and reports activation when nothing is recorded; `entity-readiness/wildlife/deer#DR-01` - Scouting charges and reports activation without recording; `entity-readiness/wildlife/goose#WLD-goose-H1` - Scout charges and reports activation when nothing is recorded; `entity-readiness/wildlife/rabbit#WLD-rabbit-H1` - same defect (canonical WLD-RABBIT-01); `entity-readiness/wildlife/vole#WLD-vole-H1` - same defect.
- Fix sketch: return a `recorded` flag from the engine (or detect the unchanged state) in `registry/wildlife.ts#scout_wildlife`; skip the ledger post and return `NO_WILDLIFE_OBSERVATION`/`NO_WILDLIFE_DETECTED` with `seamActive: false` when nothing was recorded; derive both flags from returned state; optionally require a planted stand before charging.
- Acceptance: planted host crop in season with a non-zero draw charges once, stores one `WS-*` record and reports seam active; bare/fallow field charges nothing, cash is unchanged and seam stays inactive.
- Priority: P0 - a paid no-op with a false activation claim burns player cash on every unseamed scout.

### K2. Payback guard prices a saturated loss the damage path cannot deliver (5 High; 5 findings across 5 audits)
- Root cause: `economicThresholdForSpecies` computes `maxLoss = min(0.18, damagePerAnimalDay x exposureDays)` for the purchase decision, but settlement applies only `pressure x damagePerAnimalDay` per day averaged by GDD and weighted by the 0.15-0.22 season quality index. Every species saturates at the 0.18 cap in the guard, so controls are recommended that cannot repay: crow ~505 c/acre max (12,600 priced), deer fence threshold 0.370 vs >1 warranted (1,299 c real vs 5,200 c cost), goose max 668 c/acre (below 900 c cheapest control), rabbit max 780 c/acre (below 900 c repellent), vole max 1,120 c/acre (below 1,400 c control). Source-verified arithmetic.
- Modules/files: `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` (311-343), `#wildlifeTreatmentDecision` (345-409), `#wildlifeExposureDaysForSpecies` (311-319), `#MAX_WILDLIFE_DAMAGE_SHARE` (0.18); settlement `#wildlifeFieldFactor` (506-533); `src/farmbench/engine/phenology.ts#seasonQualityIndex` (740-778, 943-976); `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (1106-1121) for crow's harvest path.
- Representative findings: `entity-readiness/wildlife/crow#WLD-crow-H2` - Payback guard prices an 18% season loss the quality path cannot deliver, and ignores the harvest path that can; `entity-readiness/wildlife/deer#DR-04` - Payback multiplies daily damage by exposure days; `entity-readiness/wildlife/goose#WLD-goose-H2` - Full 18% season loss priced while the damage path removes at most ~0.67%; `entity-readiness/wildlife/rabbit#WLD-rabbit-H2` - ~9x optimistic guard; `entity-readiness/wildlife/vole#WLD-vole-H2` - ~10x optimistic guard.
- Fix sketch: price the guard from the season-integrated loss actually realized by `wildlifeFieldFactor` (mean seasonal band x sensitivity x crop value), or split per-day damage from a season exposure integral and clamp to the species band rather than the global cap; use the field's crop value where available; for sunflower add the harvest bird-exposure path; document when the control cannot pay.
- Acceptance: a pressure profile whose season-integrated preventable loss exceeds the control cost reports `treat: true`; full-pressure season for any species with its cheapest control reports `treat: false`/`BELOW_ECONOMIC_THRESHOLD` with no cash movement, and decision net benefit equals settlement-avoided loss at every pressure.
- Priority: P0 - the advertised economic guard is systematically optimistic and drives unprofitable purchases for every species.

### K3. Stale sightings fall back to hidden pressure; status publishes the exact hidden damage factor (5 Medium; 5 findings across 5 audits)
- Root cause: without a fresh observation, `install_wildlife_control` and `get_wildlife_status` fall back to hidden `wildlifePressure` with `options.seed ?? 'farmbench'`, and status always returns `fieldDamageFactor: wildlifeFieldFactor(...)`, a near-exact function of hidden pressure and control efficacy. The noisy-observation contract is bypassed by a status read. (Deer's DR-02 adds that installing a control itself silently activates the damage seam on an unscouted field, disclosing neither activation nor the hidden-pressure payback read.)
- Modules/files: `src/farmbench/engine/wildlife.ts#installWildlifeControl` (699-733, 766-773); `src/farmbench/tools/registry/wildlife.ts` (115-160, 184-200, 207-232, 236-259).
- Representative findings: `entity-readiness/wildlife/crow#WLD-crow-M1` - Status/install use un-noised hidden pressure when stale; `entity-readiness/wildlife/deer#DR-02` - Installing a control silently activates the damage seam; `entity-readiness/wildlife/goose#WLD-goose-M1` - same hidden-pressure leak including `fieldDamageFactor`; `entity-readiness/wildlife/rabbit#WLD-rabbit-M1` and `entity-readiness/wildlife/vole#WLD-vole-M1` - same defect (canonical WLD-RABBIT-02 / WLD-VOLE-02).
- Fix sketch: require a fresh observation for decisions (specific code such as `NO_FRESH_OBSERVATION` or `SCOUT_REQUIRED`) or return advisory nulls; make the seed mandatory; omit `fieldDamageFactor` or report it as a banded advisory derived from the observation when stale; disclose `damageModelActivated` on install or refuse install before cash moves.
- Acceptance: fresh sighting -> decisions use observed values only; stale sighting -> pressure/decision null, no hidden read, no exact `fieldDamageFactor`; install on an unscouted field either refuses or states activation.
- Priority: P1 - information leak that also enables unbounded install decisions; same seam fix across all species.

### K4. Seasonal pressure band runs past the damage window (4 Medium; 4 findings across 4 audits)
- Root cause: the triangular band and the vulnerable window share the run-day coordinate but not the same bounds, so scouting and payback decisions see pressure for days when damage is gated off. Crow: band days 101-299 vs window ending 260 (39 excess days). Goose: band 31-209 vs window ending 150 (59 excess days). Rabbit: band 0-169 vs window ending 90 (79 excess days). Vole is the inverse and mild: window 365 but band only ~150 days, so the window is vacuous rather than harmful (listed under K9 as Low).
- Modules/files: `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` (45-84), `#wildlifePressure` (223-228), `#wildlifeVulnerableOnDay` (488-500).
- Representative findings: `entity-readiness/wildlife/crow#WLD-crow-M2` - Seasonal pressure runs 39 days past the damage window; `entity-readiness/wildlife/goose#WLD-goose-M2` - 59 days past; `entity-readiness/wildlife/rabbit#WLD-rabbit-M2` - 79 days past (NEW-01 in the prior run); `entity-readiness/wildlife/vole#WLD-vole-L6` - window exceeds band (inverse, Low).
- Fix sketch: zero pressure outside `vulnerableFromDay`/`vulnerableToDay`, or publish `outsideDamageWindow` and exclude those days from treatment decisions; do not widen the damage window without calibration.
- Acceptance: mid-window day -> pressure drives damage and recommendations; out-of-window day (e.g. crow 280, goose 180, rabbit 120) -> pressure zero or flagged with `treat: false`.
- Priority: P2 - misleads decisions but causes no direct ledger or state corruption.

### K5. Sunflower harvest bird loss is decoupled from seeded crow pressure (1 Medium; 1 finding across 1 audit)
- Root cause: `birdDamagePctForExposure` depends only on crop id, days past maturity and netting; it never reads crow pressure, season or the field's wildlife observation. Netting saves the same share at zero crow pressure, and the two crow loss models disagree, so scouting cannot connect to the largest crow consequence. (Note: `lat.md/precision-agronomy.md` says the field observation readout now projects the same `birdDamagePctForExposure` share as settlement, so the readout agrees with settlement - but both remain decoupled from pressure.)
- Modules/files: `src/farmbench/engine/wildlife.ts#birdDamagePctForExposure` (437-462); `src/farmbench/engine/crop-completion-harvest.ts` (1106-1121).
- Representative findings: `entity-readiness/wildlife/crow#WLD-crow-M3` - Sunflower harvest bird loss is decoupled from seeded crow pressure.
- Fix sketch: scale exposure by the seeded crow pressure (or the fresh observation) and publish the same factor in the field readout and the harvested lot's `birdDamagePct`.
- Acceptance: high crow pressure with delayed harvest loses more than low pressure; zero crow pressure produces zero exposure loss.
- Priority: P1 - crow's dominant loss path is disconnected from the whole pressure/observation model.

### K6. Schema admits `enforcePayback` aliases the handler ignores (5 Low; 5 findings across 5 audits)
- Root cause: `input-schema-fallbacks.ts` generates `enforcePayback`/`enforce_payback` for install, and they validate and normalize, but `registry/wildlife.ts` reads only `advisoryOnly`; `noiseMultiplier` is likewise admitted by `scout_wildlife` but hardcoded to 1 and echoed in `ignoredArgs`.
- Modules/files: `src/farmbench/tools/input-schema-fallbacks.ts` (116-121); `src/farmbench/tools/registry/wildlife.ts` (141).
- Representative findings: `entity-readiness/wildlife/crow#WLD-crow-L1`, `deer` (folded in stage 5), `goose#WLD-goose-L1`, `rabbit#WLD-rabbit-L1`, `vole#WLD-vole-L1` - Schema admits enforcePayback aliases the handler ignores.
- Fix sketch: map the aliases to the payback flag or drop them from the generated schema; keep the `ignoredArgs` echo for noise or remove the noise key.
- Acceptance: alias changes behaviour or is absent from the schema; default below-threshold install still refuses with no cash movement.
- Priority: P2 - silent contract drift, no ledger effect.

### K7. Scout ignores owner hours and sensor noise (5 Low; 5 findings across 5 audits)
- Root cause: `scout_wildlife` charges cash but consumes no owner hours and has no owner-hour rejection, and noise is fixed at 1, unlike `scout_field_visit` in `registry/info-economy.ts` (626-641).
- Modules/files: `src/farmbench/tools/registry/wildlife.ts` (46, 48); compare `src/farmbench/tools/registry/info-economy.ts#scout_field_visit`.
- Representative findings: `entity-readiness/wildlife/crow#WLD-crow-L2`, `goose#WLD-goose-L2`, `rabbit#WLD-rabbit-L2`, `vole#WLD-vole-L2`, `deer` (folded in stage 6).
- Fix sketch: charge `scoutingOwnerHours(acres)` through `ownerHoursError`, and honour a sensor/noise input or drop its schema key.
- Acceptance: zero owner hours available -> standard hours rejection; a sensor subscription lowers noise.
- Priority: P2 - economy inconsistency across scouting tools, not a blocker.

### K8. Alert and status payloads omit threshold and active controls (5 Low; 5 findings across 5 audits)
- Root cause: `wildlifeAlerts` carries species, pressure and an enabling tool, but not the economic threshold or installed control ids/efficacy; vole's status also lacks an explicit `nextStep`/`enablingTool`. Deer's DR-05 adds no alert for expiring controls or stale observations, so protection can lapse silently.
- Modules/files: `src/farmbench/engine/wildlife.ts#wildlifeAlerts` (835-885); `src/farmbench/tools/registry/wildlife.ts` (193-262).
- Representative findings: `entity-readiness/wildlife/crow#WLD-crow-L3`, `goose#WLD-goose-L3`, `rabbit#WLD-rabbit-L3`, `vole#WLD-vole-L3` - alert omits threshold and active controls; `deer#DR-05` - no alert for expiring controls or stale observations.
- Fix sketch: add `economicThresholdPressure`, active control ids/efficacy, and a `nextStep`/`enablingTool` to status; alert when best active efficacy drops below a band or the observation goes stale.
- Acceptance: alert payload contains threshold and controls, and a fence near expiry raises an expiring alert; no alert below 0.3 pressure or without a fresh sighting, and no seam -> no alerts.
- Priority: P2 - observability gap, no settlement impact.

### K9. Prompt premise drift versus current source (5 Low; 5 findings across 5 audits)
- Root cause: the wildlife plan prompts describe an older model (cap 0.4, `0.25 + 0.75 x` seasonal formula, active days 0-45, state-derived observation caps) while source has cap 0.18, a pure triangular band, species-specific windows (0-150 goose, 40-260 crow, 0-365 vole, 0-90 rabbit) and constant caps 4/12/30. `lat.md/precision-agronomy.md` documents the 0.18 cap as intentional, so the fix is to the prompts, not the source.
- Modules/files: `prompts/plan-prompt/wildlife-02-goose.md`, `-03-crow.md`, `-04-vole.md`, `-05-rabbit.md` (deer prompt drift folded in stage 3/8); `src/farmbench/engine/wildlife.ts` (45-84, 150-157, 204-231).
- Representative findings: `entity-readiness/wildlife/crow#WLD-crow-L4`, `goose#WLD-goose-L4`, `rabbit#WLD-rabbit-L4`, `vole#WLD-vole-L4` - Prompt premise drift.
- Fix sketch: correct the prompt premises to the implemented model; no source change.
- Acceptance: prompts state the implemented cap, band formula, windows and caps.
- Priority: P2 - misleads future audits and agent planning, not the game loop.

### K10. Install rejection payload lacks recovery detail (5 Low; 5 findings across 5 audits)
- Root cause: `INSUFFICIENT_FUNDS` from install returns only `{fieldId, controlId}` while the scout path returns `enablingTool`, `requiredCents`, `cashCents`; `BELOW_ECONOMIC_THRESHOLD` returns no threshold or observed pressure.
- Modules/files: `src/farmbench/engine/wildlife.ts` (696-698); `src/farmbench/tools/registry/wildlife.ts` (157).
- Representative findings: `entity-readiness/wildlife/crow#WLD-crow-L5`, `goose#WLD-goose-L5`, `rabbit#WLD-rabbit-L5`, `vole#WLD-vole-L5`, `deer` (folded).
- Fix sketch: include `enablingTool: 'borrow_operating_line'`, `requiredCents`, `cashCents`, and for the threshold code the observed pressure, threshold and `advisoryOnly` hint.
- Acceptance: rejection names the enabling tool and shortfall; no state or cash changes on rejection.
- Priority: P2 - agent recovery quality only.

### K11. Rabbit's only control is short-lived, multi-target and decays to ~11% efficacy (1 Medium; 1 finding across 1 audit)
- Root cause: `repellent` (900 c/acre, 0.38 efficacy, 30-day persistence, 0.009/day habituation) is the only rabbit control and also targets deer and goose. Covering rabbit's 90-day window needs three purchases (2,700 c/acre) with the third month at low efficacy.
- Modules/files: `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` (115-123), `#controlEfficacy` (274-293).
- Representative findings: `entity-readiness/wildlife/rabbit#WLD-rabbit-M3` - The only control is short-lived, multi-target and decays to ~11% efficacy (canonical WLD-RABBIT-08).
- Fix sketch: add a rabbit-specific durable control (e.g. exclusion fencing profile) or lengthen persistence/reduce habituation; publish the coverage gap in status.
- Acceptance: one purchase covers the full 90-day window at useful efficacy; duplicate active control still refused and the cap still enforced.
- Priority: P2 - design gap that interacts with K2 (even a perfect guard cannot pay).

### K12. Threshold floor applied in the damage path makes damage a step function (1 Low; 1 finding across 1 audit)
- Root cause: `wildlifeFieldFactor` applies the control break-even threshold as a biological no-damage band, so just below it damage is exactly zero and just above it is the full `pressure x 0.045`.
- Modules/files: `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` (520-522).
- Representative findings: `entity-readiness/wildlife/deer#DR-03` - Threshold applied in the damage path makes damage a step function.
- Fix sketch: keep the floor in the purchase decision only, or ramp damage between a biological threshold and the economic one.
- Acceptance: 0.12 -> no damage and no recommendation; 0.14 -> `0.14 x 0.045` damage with positive net benefit; 0 -> zero damage and factor 1.
- Priority: P2 - continuous-pressure realism, bounded.

### K13. Stale schema entry and enabling-tool comment drift (2 Low; 2 findings across 2 audits)
- Root cause: `input-schema-fallbacks.ts` still lists `record_wildlife_observation`, which has no registered tool, and the enabling-tool comment in `wildlife.ts` points at `tool-codes.ts` (the error taxonomy) instead of the tool registry.
- Modules/files: `src/farmbench/tools/input-schema-fallbacks.ts` (109); `src/farmbench/engine/wildlife.ts` (169-172).
- Representative findings: `entity-readiness/wildlife/rabbit#WLD-rabbit-L6`, `vole#WLD-vole-L7` - Stale schema entry and enabling-tool comment drift (canonical WLD-RABBIT-05/06, WLD-VOLE-05/06).
- Fix sketch: remove the unregistered entry or register the tool; point the comment at `src/farmbench/tools/registry.ts`.
- Acceptance: every fallback tool name resolves in `TOOL_REGISTRY`.
- Priority: P2 - hygiene.

## Cross-cutting root causes
- One damage/payback authority split (`economicThresholdForSpecies` vs `wildlifeFieldFactor`) drives K2, K12 and aggravates K11 - the purchase decision and settlement never share a loss model.
- The noisy-observation contract is bypassed in three places (K1 activation flags, K3 stale fallback and exact factor, K4 pressure outside the window) - all read hidden or impossible state rather than a fresh observation.
- The run-day coordinate has two unsynchronized bounds (band vs vulnerable window) - K4 for crow/goose/rabbit, inverse for vole.
- Tool contract drift is shared across all five species (K6, K7, K8, K10) and is identical per species, so one fix covers all audits.
- Prompt premises lag the source (K9) - the same old model is described in four prompts.

## Backlog overlap hints
- wildlife - likely overlaps CORE_BACKLOG modules: pests (30 clusters), agronomy (5), predation (4); the backlog domain table shows wildlife 16 clusters and pest 30, mostly `engine-change`.
- beneficial/wildlife controls - overlaps the beneficial family digested in C08 (beneficials engine) and the pest settlement path in `pests`.
- No CORE_BACKLOG packet id names wildlife/pest directly; the 13 decision packets are catalog/economy packets (e.g. grading-tables, market-prices-premiums), so no packet overlap to cite.

## Context notes
- All five reports are source-verified, not re-probed at runtime; the "enhancement pass summaries" say they were re-verified against current source (seed 42, 365 days) with no runtime probe - no claim here is a runtime measurement.
- Richest audits: crow and goose (full 8-stage + verification docs); deer is the shortest (56 lines) and folds several shared findings into stage rows, so its per-species count is understated relative to the others (2 High, 1 Medium, 2 Low).
- Lat.md context: I spotted `lat.md/precision-agronomy.md` in `/workspace/farmer-bench/lat.md`; the working-directory `/workspace/board_game/lat.md` has no wildlife sections, so cross-repo links were not validated against the board_game graph.
- Audit inconsistency: deer DR-04 and crow/rabbit/vole H2 are the same defect with different arithmetic presentations (threshold 4x low vs season-average impossibility) - merged into K2 rather than counted as separate defects.
- Items needing owner decisions: whether `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (documented intentional) should be lowered to species bands; whether controls should ever pay for goose/rabbit/vole given the measured maxima; whether sunflower harvest bird loss should be driven by crow pressure.
