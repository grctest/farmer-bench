# Findings and fixes — waterhemp (waterhemp)

**Verdict:** Partially functional. Technical support: partial — generic weed pressure, seedbank and resistance machinery are live, but none is waterhemp-specific; the 1,800¢/0.85/0.30 band is never charged or settled at the species level. Economic result: **Not demonstrated** (no runtime probe); source shows weed-pass charges of 800/1,400/2,800¢/acre from `WEED_TOOL_ECONOMICS`, not the advertised 1,800¢/acre.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live model provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; no result below is `runtime-probed`.

Evidence labels: **source-verified** (read directly from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated doc/test, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit material; may preserve finding IDs but cannot establish current status). Source-derived arithmetic can prove an impossibility; it cannot prove a dispatcher path succeeds.

Every finding below is **source-verified** against current `src/farmbench` unless explicitly labelled `historical`. Each has an exact file/symbol fix and a positive/negative regression pair. Severity: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead or materially misleading), Medium (partial mechanic/hidden state/material friction), Low (localized schema/doc/helper drift).

### WH1 — High — No engine writer for `field.cropQuality.settledPestProfileId`

**Evidence (source-verified):** `crop-completion.ts:2190-2192` reads the override; no `src/` assignment exists (only tests). `lat.md/precision-agronomy.md:49` claims a state-derived id is booked. Waterhemp is therefore never the settlement-named profile even if an agent scouts it.

**Fix:** Add a nightly writer beside `infectionPressure` telemetry in `agronomy.ts#advanceAgronomy` recording the profile chosen by `profileForCropState`.

**Positive regression:** A field with `settledPestProfileId="waterhemp"` books 1,800¢/0.85/0.30 at harvest.

**Negative regression:** A real season leaves the field undefined; settlement re-selects a disease profile (current defect).


### WH2 — High — Waterhemp's published economics are advisory-only; live weed control uses a different ladder

**Evidence (source-verified):** `PEST_PROFILES.waterhemp` (`pests.ts:223-236`) advertises 1,800¢/0.85/0.30, but `agronomy.ts#weedCompletionCharges:412-439` charges `WEED_TOOL_ECONOMICS` 800/1,400/2,800¢/acre (`application-constraints.ts:1428-1438`); `pestPressureComponents:531-533` hard-codes `herbicideEfficacy: 0`; `advanceWeedSeedbank` (`soil.ts:1134-1151`) is species-agnostic; `weedSeedBankEntryAfterControl` (`:1496`) has only test callers even though `weedSeedBaseReturn` recognises waterhemp in `BLOCKING_WEED_SPECIES`. At harvest `crop-completion.ts:2045-2064` passes disease-only pressure to `profileForCropState`, which cannot select a weed profile.

**Fix:** Thread the species id from scouting into `advanceWeedSeedbank`/`weedSeedBankEntryAfterControl` and charge the 1,800¢/acre band through the weed-tool handler when the chosen guild is waterhemp.

**Positive regression:** A waterhemp pass on corn charges 1,800¢/acre and persists 0.85-efficacy seedbank return.

**Negative regression:** Today a herbicide pass charges 2,800¢ and seedbank growth is identical for waterhemp and a cosmetic weed.


### WH3 — Medium — Settlement prices a fixed 100,000¢/acre crop value, not the lot's realised value

**Evidence (source-verified):** `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100_000` (`pests.ts:343`) is used at `crop-completion.ts:2201`, so any booked pest economics use a flat band rather than the corn/soybean lot's own value.

**Fix:** Pass the lot's settled crop value into `pestSettlementEconomics` or label the booking as a provisional band.

**Positive regression:** Two corn lots of different realised value price the same pressure differently.

**Negative regression:** Today both price identically at 100,000¢/acre.


### WH4 — Medium — `pestDegreeDayPressure` and `pestDailyGrowth` have no callers anywhere

**Evidence (source-verified):** `pests.ts#pestDegreeDayPressure:543` and `#pestDailyGrowth:682` have zero references in `src/` or `tests/`. `lat.md/precision-agronomy.md:45` correctly calls them advisory; the prompt treats this as a documented gap to expose, not a source defect.

**Fix:** Expose them through `field-work-advisory.ts#pestEpidemiologyAdvice` with an `advisoryOnly:true` label, or delete the dead exports and update the doc.

**Positive regression:** An advisory tool returns a degree-day pressure and growth band explicitly labelled advisory.

**Negative regression:** Assert no production module imports either symbol and no settlement path prices them.


### WH5 — Medium — No beneficial organism targets the audited guilds

**Evidence (source-verified):** `BENEFICIAL_PROFILES` (`beneficials.ts:24-57`) targets only soybean aphid, corn rootworm and gray leaf spot; `cropRelevantBeneficialSuppression` returns exactly 1 for waterhemp, and `release_beneficials` is refused by `beneficialTargetsCrop` before any charge.

**Fix:** Add a defensible waterhemp target to a beneficial profile, or stop advertising `release_beneficials` as an enabling tool for this guild.

**Positive regression:** A targeted release lowers `beneficialSuppression` below 1 on a corn field.

**Negative regression:** Today a paid release is refused with `INCOMPATIBLE_BENEFICIAL` before any ledger post.


### WH6 — Low — Waterhemp control bands are not bound as provisional machine-readable provenance

**Evidence (source-verified):** `PEST_PROFILES.waterhemp` carries no `provisional` flag and `PROVISIONAL_REGISTER` has no corresponding row, so the 1,800¢/0.85/0.30 bands are inline literals with no owner/issue/source binding even though they are estimate-grade.

**Fix:** Add a `PROVISIONAL_REGISTER` row for the waterhemp control band and bind it to `SOURCE_REGISTER`.

**Positive regression:** A provenance lookup returns the band with its issue id and source binding.

**Negative regression:** Today the lookup returns nothing.


### WH7 — Low — Advisory-only claim in the prompt is stale for three of five helpers (historical)

**Evidence (historical):** `pestLossBand` is live via `pestSettlementEconomics` (`pests.ts:428`, `crop-completion.ts:2198`), `projectResistanceTrajectory` via `agronomy.ts:333`, and `pestTreatmentDecision` via `pests.ts:389`/`field-work-advisory.ts:163`. `lat.md/precision-agronomy.md:45-47` already reflects this; the prompt text does not.

**Fix:** Update the stale prompt/reference text, keeping only `pestDegreeDayPressure` and `pestDailyGrowth` classified as dead advisory helpers.

**Positive regression:** A reference re-read names the live call paths and confirms the two dead exports.

**Negative regression:** Not a source defect — `historical`/stale-reference.



## Now-fixed / resolved items (verified against current source)

Predecessor finding **PF4** claimed the advisory helpers `pestLossBand` and `projectResistanceTrajectory` had no production callers. That claim is **resolved in current source** and is retained only as `historical`/stale-reference, not counted as a current defect:

- `pestLossBand` now prices real harvest settlement via `pests.ts#pestSettlementEconomics:423-442` → `crop-completion.ts:2198`; `lat.md/precision-agronomy.md:45` already reflects this.
- `projectResistanceTrajectory` now seeds season-opening resistance in `agronomy.ts#fieldMoaResistance:333-337` (live via `observe-alerts.ts:1515` and `invariants.ts:500`); `lat.md/precision-agronomy.md:47` already reflects this.
- `pestTreatmentDecision` is live in `pests.ts#pestObservationAlerts:389` and `field-work-advisory.ts#pestEpidemiologyAdvice:163`.

Only `pestDegreeDayPressure` and `pestDailyGrowth` remain genuinely caller-free, which the design doc declares advisory (`lat.md/precision-agronomy.md:45`) and the prompt explicitly treats as a documented gap to expose rather than a defect. `pests.ts` has mtime 2026-11-26 23:06, earlier than the dated pack (2026-11-27 18:45); no later source change to the pest engine was found, so the remaining findings were re-derived and re-verified rather than assumed from the prior report.

## Historical / stale-reference note

Prior checked-in packs under `prompt_results/` are `historical` evidence; where they disagree with current `src/farmbench`, the source is authoritative. This re-run re-derived findings from current source first and only then checked the predecessor pack: the only predecessor claim resolved by later source is the advisory-only status of `pestLossBand`/`projectResistanceTrajectory`/`pestTreatmentDecision` (table above); all other predecessor gaps were re-verified as current and are restated here with exact current line numbers. No source, test, catalog, config, `lat.md/`, prompt or golden artifact was modified; only this folder was rewritten.
