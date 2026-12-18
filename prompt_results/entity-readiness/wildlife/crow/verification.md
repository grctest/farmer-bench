# Verification — crow

## What was verified and how

- Method: direct source reads of current files, plus `lat.md/` design docs (non-test Markdown only), root `README.md` and `CHANGELOG.md`. No `plans/`, `deferred/` or `lat.md/tests/**` was used to establish current status. No test command, full check chain, dispatcher probe, live model provider or code modification was performed (operator constraints).
- Lore/implementation map used: `lat.md/precision-agronomy.md#Vertebrate pests#Seeded pressure`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`.
- Evidence classes: **source-verified** = read from current source on the audit date; **committed-artifact** = current design doc or published config; **historical** = prior report in this folder; **runtime-probed** = would require executing the dispatcher. This report contains no runtime-probed claims.

## Fixed-seed dispatcher probe

**Skipped.** The prompt's optional public-dispatcher probe requires explicit operator authorization, which was not given, and the operator explicitly forbids tests and probes to save compute. Runtime behavior of `crow` was **not re-probed**; all conclusions rest on static file/symbol evidence and source-derived arithmetic.

## Gate-by-gate verification summary

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 Identity/profile | Pass | Pass | n/a | Pass (constants published) | Pass | n/a | n/a | Pass |
| 2 Seeded pressure | Pass | Pass | Pass (source path) | Pass | Partial (CRW-03) | Pass | Not re-probed | Pass (with CRW-03) |
| 3 Threshold floor | Pass | Pass | Pass | Pass | Pass | Pass | Not re-probed | Pass |
| 4 Live damage | Pass | Pass | Pass | Pass (reaches quality) | Partial (CRW-01/02/03) | Pass | Not re-probed | Partial |
| 5 Control install | Pass | Pass | Pass | Pass | Partial (CRW-01/05) | Pass (cash once) | Not re-probed | Partial |
| 6 Observation/alerts | Pass | Pass | Pass | Pass (advisory) | Partial (CRW-02/03/06) | Pass | Not re-probed | Partial |
| 7 Failure modes | Pass | Pass | Pass | Pass | Partial (CRW-01/05/06) | Pass | Not re-probed | Partial |
| 8 Profit/invariants | n/a | n/a | n/a | Consequential only | n/a | Pass (durable) | Not verifiable (CRW-04/08) | Not verifiable |

## Symbol checklist from the prompt (all traced)

- `src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES` — `crow` profile present, values match prompt (source-verified).
- `#wildlifePressure` — dedicated `wildlife` stream, seeded uniform × baseline-free `max(0,1−|day−200|/100)`, 2-dp rounding (source-verified).
- `#MAX_WILDLIFE_DAMAGE_SHARE` = 0.18; `#WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` = 100,000 (source-verified).
- `#wildlifeFieldFactor` — identity 1 without seam; capped damage; called from `agronomy.ts#createAgronomySystem` (line 1742) and folded by `fieldPestQuality` into persisted crop quality (source-verified).
- `#economicThresholdPressure` (`pests.ts`) and `#economicThresholdForSpecies` (`wildlife.ts`) — single authority; floor applied at `wildlifeFieldFactor` line 523 and install decision (source-verified).
- `#WILDLIFE_CONTROLS` / `#installWildlifeControl` — `bird_netting` targets crow, priced, capped, habituating/expiring, suppresses crow in the same damage math (source-verified).
- `#wildlifeObservation` / `#recordWildlifeObservation` / `#wildlifeAlerts` / `#buildObservation` — bounded, noisy, advisory, catalogue published (source-verified).
- `src/farmbench/engine/tick.ts#runTick` — no wildlife-specific mutation; seam and records persist across ticks (source-verified absence).
- `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` — traced for all three wildlife tools; exactly one registration each, no placeholder/shadow, phase gates correct (source-verified).
- Callers of every named helper were searched; no dead helper was found on the crow path (`wildlifeControlCatalogue`, `economicThresholdForSpecies`, `wildlifeTreatmentDecision`, `wildlifeFieldFactor`, `wildlifeAlerts`, `wildlifeCropDamageComplaint` all have live callers).

## What source cannot prove

- That a fixed-seed 365-day run reaches terminal state without harness faults.
- That a crow-host field with netting outperforms no netting in realized NAV/cash (no paired run).
- That the day-261–299 pressure mismatch or stale hidden-pressure fallback manifests in a particular provider session (would need a probe).

## Consistency with committed artifacts

- Matches `lat.md/precision-agronomy.md#Vertebrate pests#Seeded pressure`: opt-in seam, identity factor 1, hidden pressure authoritative after stale sightings, noisy observations, bounded caps — all present. The doc's "stale sighting reports null pressure" is true for `observedPressure` but the status tool's exact `fieldDamageFactor` and hidden `decisionValues` are not described there, which is the basis of CRW-01/02 (source-verified divergence).
- Matches `lat.md/tool-catalog.md` and `lat.md/tool-domains.md`: three wildlife tools registered in `field_work`/`observability` surface with correct phases; `get_wildlife_status` read-only.
- Matches the prompt's "post-remediation" notes: WLD-\*-09/05, WLD-\*-03/04 and WLD-\*-08 are resolved (see `findings-and-fixes.md#Resolved since prior audit`); the four named remaining caveats are carried as CRW-01/02 (stale hidden pressure + exact factor), CRW-03 (39-day band tail) and CRW-04 (decoupled sunflower bird loss), plus CRW-07 (cap-based payback).

## Final verdict

**Partially functional.** Technical support is source-verified end to end with four open mechanics caveats; economic viability is **not verifiable** from a source-only audit and no runtime success is claimed.
