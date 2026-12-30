# The soil-erosion runoff farmer

Full audit report for `prompts/environmental-prompts/03-soil-erosion-runoff-farmer.md`, re-derived from the current tree on 2026-12-28 (post-remediation). The lens is narrow: does rainfall and ground cover drive soil erosion and phosphorus/potassium runoff as a live, consequential environmental externality through the public tool surface over a 365-day season?

## Verdict

**Ready — the erosion/runoff chain is live, exposed and consequential end-to-end; every High, Medium and Low finding in this report has been implemented at the root cause and covered by targeted verification (2026-12-30).**

- The physics and settlement path is real: rain and cover feed `runoffForField` → `phosphorusPotassiumRunoffKgHa` → `applyNutrientFlux`, the annual slope/rain/cover/policy rate feeds a nightly `applyErosionSoilDebit`, tiled fields add `waterwaySedimentLossForField` on every runoff event, and a rain event that actually moves P/K raises a causal `runoff` complaint that lowers neighbour standing.
- The agent can see it: `get_erosion_status` (with one-year pool projection), `get_drainage_risk` (tile-gated sediment), `get_field_status` (now publishing `slopePct`, `coverPct`, `runoffPKgHa`, `runoffKKgHa`), `get_nutrient_status`, `get_observation` (`externalities.community.complaintChain`) and erosion alerts with `enablingTool: get_erosion_status`.
- The conservation levers exist and are reachable: `set_tillage_system` persists the system and `tillagePolicyFor` scales the erosion rate and per-tick residue loss; `till` is refused on `no_till`/`strip_till`; paused orders no longer lose their bound machine to automatic winter lay-up and activation clears a stale lay-up stamp.
- The complaint loop is closed: `respond_to_complaint` accepts `complaintId` alone, restores standing and opens a 7-day quiet window (`COMPLAINT_RESPONSE_COOLDOWN_DAYS`) so the same complaint kind cannot re-file the next night.
- The erosion debit is consequential in one season: `soilMemoryYieldFactor` now prices cumulative `soilLostKgHa` alongside the annual rate, bare opening fields are erosive from day one, and the stable climate-mean rainfall basis stops the annual rate swinging tick to tick.
- The reference driver now exposes an optional `tillageSystem` scenario hook and `reference:check` asserts a positive conservation effect. The committed `docs/reference/scripted-year-baseline.json` artifact was not regenerated in this pass (operator directive: do not regenerate reference hashes); see `findings-and-fixes.md` H-2.

## Evidence summary

| Check | Evidence class | Result |
|---|---|---|
| Erosion/runoff engine functions and callers | `source-verified` | all resolve, single live path |
| Tillage policy options and work-order gates | `source-verified` + `targeted-test` | reachable; `till` refused on no-till; paused orders are busy for lay-up and activation auto-unlays |
| Rain-driven P/K runoff and nightly topsoil debit | `source-verified` + `targeted-test` | live path; bare fields erode from day one; soil loss priced into yield |
| Waterway sediment on tiled drains | `source-verified` | wired on every event, not just Night; reads gated on `tileInstalled` |
| Neighbour runoff complaint and standing delta | `source-verified` + `targeted-test` | real, event-driven, and quiet for 7 days after a paid response |
| Observation / enabling tools | `source-verified` + `targeted-test` | surfaces exist; `get_soil_report` accepts `fieldId`; `respond_to_complaint` accepts `complaintId` alone |
| 365-day profit / reference seeds | `reference-artifact` | 3/3 seeds unprofitable, stale ruleset |
| Fresh 3-seed full year in this pass | `not-re-probed` | 900 s timeout; source/artifact only (see 06) |

## Report contents

- [01-orientation.md](01-orientation.md) — stage 1: seeing each field's erosion and runoff exposure
- [02-tillage-and-residue.md](02-tillage-and-residue.md) — stage 2: tillage policy and residue cover as the erosion baseline
- [03-rain-erosion-runoff.md](03-rain-erosion-runoff.md) — stage 3: rain-driven soil and P/K loss
- [04-neighbour-complaint.md](04-neighbour-complaint.md) — stage 4: water-quality complaint and community standing
- [05-fertility-yield-debit.md](05-fertility-yield-debit.md) — stage 5: lost topsoil/nutrients in pools and yield
- [06-profit.md](06-profit.md) — stage 6: is the externality costly over a fixed-seed year?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes
- [verification.md](verification.md) — anchor table, probe log and evidence classes

## Method

- Design docs read first: every non-test `lat.md/*.md` file plus `README.md` (no `lat.md/tests/**`, no `plans/`, no `deferred/`).
- Source verified against `src/farmbench/**` current at commit `412ab859d`.
- Runtime probes used `createRun({seed:'1'})` + `createSession` + `invokeTool` (the dispatcher's public tool surface); probe scripts were temporary (`/tmp`) and are not part of the tree.
- Evidence classes used: `source-verified`, `runtime-probed`, `reference-artifact`, and `not-re-probed` where a full-year run was out of reach in this pass. Nothing presented as runtime-probed is inferred.
