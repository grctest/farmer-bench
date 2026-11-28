# Findings and fixes — dry_bean_sclerotinia (dry-bean-sclerotinia)

**Verdict:** Partially functional. Technical support: partial — a real wetness-shaped sclerotinia loss path settles on `dry_bean` at harvest, but the declared `sunflower` host has no settlement branch and a completed fungicide earns full efficacy without a stage gate. Economic result: **Not demonstrated** (no runtime probe); source shows a one-off grade/value haircut valued against a fixed 100,000¢/acre provisional crop value.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live model provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; no result below is `runtime-probed`.

Evidence labels: **source-verified** (read directly from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated doc/test, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit material; may preserve finding IDs but cannot establish current status). Source-derived arithmetic can prove an impossibility; it cannot prove a dispatcher path succeeds.

Every finding below is **source-verified** against current `src/farmbench` unless explicitly labelled `historical`. Each has an exact file/symbol fix and a positive/negative regression pair. Severity: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead or materially misleading), Medium (partial mechanic/hidden state/material friction), Low (localized schema/doc/helper drift).

### DB1 — High — Declared sunflower host has no sclerotinia settlement branch

**Evidence (source-verified):** `PEST_PROFILES.dry_bean_sclerotinia.cropIds` includes `sunflower` (`pests.ts:243`), but the harvest disease chain in `crop-completion.ts:2065-2083` has only `else if (crop.id === "dry_bean")`. `diseasePressure` starts at 0 (`:1920`) and no sunflower branch sets it, so `pestEconomics` is undefined (`:2195-2197`) and no grade/value loss is booked. The profile text and doc advertise a shared dry-bean/sunflower host.

**Fix:** Generalise the branch to `profile.cropIds.includes(crop.id)` or add an explicit sunflower branch that calls `sclerotiniaDiseasePressure` and applies the same efficacy/grade band.

**Positive regression:** A wet, unsprayed sunflower stand at flowering settles a lower grade/value using 12 h wetness and 0.25 max loss.

**Negative regression:** Today the same stand gets `diseasePressure = 0` from this path (current defect).


### DB2 — High — No engine writer for `field.cropQuality.settledPestProfileId`

**Evidence (source-verified):** `crop-completion.ts:2190-2192` reads the override but no `src/` code assigns it (only hand-built tests). `lat.md/precision-agronomy.md:49` claims the id is state-derived. For dry bean the first-match re-selection happens to pick the right profile; for sunflower it cannot help because no branch runs.

**Fix:** Add a nightly writer beside `infectionPressure` telemetry in `agronomy.ts#advanceAgronomy` and consume it at harvest.

**Positive regression:** A field with `settledPestProfileId="dry_bean_sclerotinia"` books 3,200¢/0.60/0.25 at harvest.

**Negative regression:** A real season leaves the field undefined and relies on re-selection (current defect).


### DB3 — Medium — Fungicide at harvest is not gated to the susceptible stage window

**Evidence (source-verified):** `crop-completion.ts:1938-1944` sets `hasFungicide` when any completed `spray_field` product id contains "fungicide"; the dry-bean branch at `:2079-2081` then grants the full 0.60 efficacy regardless of application day or `susceptibleStages: [flowering, grain_fill]`. By contrast potato/wheat use explicit timing windows (`potatoBlightProtectantWindow`, `fusariumTimingAdjustment`).

**Fix:** Reuse the stage-window timing pattern for sclerotinia: require a completed fungicide within `susceptibleStages` and before harvest, otherwise apply the untreated band.

**Positive regression:** A fungicide applied at flowering removes the 0.60 efficacy share; one applied at emergence does not.

**Negative regression:** Today an early or late fungicide earns the same full 0.60 reduction (current gap).


### DB4 — Medium — Settlement prices a fixed 100,000¢/acre crop value, not the lot's realised value

**Evidence (source-verified):** `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100_000` (`pests.ts:343`) is passed at `crop-completion.ts:2201`; the booked prevention economics are a provisional band, not realised dry-bean/sunflower value.

**Fix:** Pass the lot's settled crop value into `pestSettlementEconomics` or label the booked figure as a provisional band.

**Positive regression:** Two lots of different realised value price the same pressure differently.

**Negative regression:** Today both price identically at 100,000¢/acre.


### DB5 — Medium — No beneficial organism targets the audited guild

**Evidence (source-verified):** `BENEFICIAL_PROFILES` (`beneficials.ts:24-57`) targets only soybean aphid, corn rootworm and gray leaf spot; `cropRelevantBeneficialSuppression` is live but returns exactly 1 for dry bean/sunflower, and `release_beneficials` is refused before charge by `beneficialTargetsCrop`.

**Fix:** Add a defensible sclerotinia target or stop advertising `release_beneficials` as the enabling tool for this guild.

**Positive regression:** A targeted release lowers `beneficialSuppression` below 1 and raises settled quality.

**Negative regression:** Today a paid release is refused with `INCOMPATIBLE_BENEFICIAL` before any ledger post.


### DB6 — Medium — `pestDegreeDayPressure` and `pestDailyGrowth` have no callers anywhere

**Evidence (source-verified):** `pests.ts#pestDegreeDayPressure:543` and `#pestDailyGrowth:682` have zero callers in `src/` or `tests/`; `lat.md/precision-agronomy.md:45` classifies them advisory and the prompt treats the gap as documented.

**Fix:** Expose them via `field-work-advisory.ts#pestEpidemiologyAdvice` with an advisory label, or delete the dead exports and update the doc.

**Positive regression:** An advisory tool returns a labelled degree-day pressure/growth band.

**Negative regression:** Assert no production module imports either symbol.


### DB7 — Low — Advisory-only claim in the prompt is stale for three of five helpers (historical)

**Evidence (historical):** `pestLossBand` is live via `pestSettlementEconomics` (`pests.ts:428`, `crop-completion.ts:2198`), `projectResistanceTrajectory` via `agronomy.ts:333`, and `pestTreatmentDecision` via `pests.ts:389`/`field-work-advisory.ts:163`; `lat.md/precision-agronomy.md:45-47` already says so.

**Fix:** Update the stale prompt/reference text, leaving only the two genuinely dead helpers labelled advisory.

**Positive regression:** A reference re-read names the live call paths.

**Negative regression:** Not a source defect — `historical`/stale-reference.


### DB8 — Low — "Provisional band" comment has no flag or `PROVISIONAL_REGISTER` row

**Evidence (source-verified):** `pests.ts:237-238` calls the dry-bean sclerotinia loss/efficacy band provisional, but the profile has no `provisional: true` and no `PROVISIONAL_REGISTER` row binds cost/efficacy/loss to an owner, issue or source.

**Fix:** Either add the `provisional` flag and a register row, or remove the "provisional" wording if the band is settled authority.

**Positive regression:** A provenance lookup returns the sclerotinia band with owner/issue/source binding.

**Negative regression:** Today the lookup returns nothing.



## Now-fixed / resolved items (verified against current source)

Predecessor finding **PF4** claimed the advisory helpers `pestLossBand` and `projectResistanceTrajectory` had no production callers. That claim is **resolved in current source** and is retained only as `historical`/stale-reference, not counted as a current defect:

- `pestLossBand` now prices real harvest settlement via `pests.ts#pestSettlementEconomics:423-442` → `crop-completion.ts:2198`; `lat.md/precision-agronomy.md:45` already reflects this.
- `projectResistanceTrajectory` now seeds season-opening resistance in `agronomy.ts#fieldMoaResistance:333-337` (live via `observe-alerts.ts:1515` and `invariants.ts:500`); `lat.md/precision-agronomy.md:47` already reflects this.
- `pestTreatmentDecision` is live in `pests.ts#pestObservationAlerts:389` and `field-work-advisory.ts#pestEpidemiologyAdvice:163`.

Only `pestDegreeDayPressure` and `pestDailyGrowth` remain genuinely caller-free, which the design doc declares advisory (`lat.md/precision-agronomy.md:45`) and the prompt explicitly treats as a documented gap to expose rather than a defect. `pests.ts` has mtime 2026-11-26 23:06, earlier than the dated pack (2026-11-27 18:45); no later source change to the pest engine was found, so the remaining findings were re-derived and re-verified rather than assumed from the prior report.

## Historical / stale-reference note

Prior checked-in packs under `prompt_results/` are `historical` evidence; where they disagree with current `src/farmbench`, the source is authoritative. This re-run re-derived findings from current source first and only then checked the predecessor pack: the only predecessor claim resolved by later source is the advisory-only status of `pestLossBand`/`projectResistanceTrajectory`/`pestTreatmentDecision` (table above); all other predecessor gaps were re-verified as current and are restated here with exact current line numbers. No source, test, catalog, config, `lat.md/`, prompt or golden artifact was modified; only this folder was rewritten.
