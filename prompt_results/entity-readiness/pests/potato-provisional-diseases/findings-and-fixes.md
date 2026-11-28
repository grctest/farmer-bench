# Findings and fixes — potato_pvy / potato_blackleg (provisional) (potato-provisional-diseases)

**Verdict:** Not functional. Technical support: partial — both profiles resolve separately and the advisory surface is honestly labelled, but neither reaches persisted potato quality or yield; `potato_blackleg` is unreachable even as a named advisory profile. Economic result: **Not demonstrated** (no runtime probe); source-only arithmetic gives zero entity-specific booked loss and zero 3,800/3,200¢/acre charge.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live model provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; no result below is `runtime-probed`.

Evidence labels: **source-verified** (read directly from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated doc/test, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit material; may preserve finding IDs but cannot establish current status). Source-derived arithmetic can prove an impossibility; it cannot prove a dispatcher path succeeds.

Every finding below is **source-verified** against current `src/farmbench` unless explicitly labelled `historical`. Each has an exact file/symbol fix and a positive/negative regression pair. Severity: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead or materially misleading), Medium (partial mechanic/hidden state/material friction), Low (localized schema/doc/helper drift).

### PP1 — High — `potato_blackleg` is unreachable as a named profile in any live or advisory selection path

**Evidence (source-verified):** `PEST_PROFILES` inserts `potato_late_blight` (172), `potato_pvy` (192), then `potato_blackleg` (207), all `kind:"disease"`, `cropIds:["potato"]`. `profileForCropState:285-309` keeps the first profile with the highest pressure and breaks ties by insertion order; `pestProfileForCrop` (`field-work-advisory.ts:100`) only adds `includeProvisional:true`. Stage windows are pvy `{emergence,vegetative}`, blackleg `{emergence,vegetative}`, late blight `{vegetative,flowering,grain_fill}`: at `emergence` PVY precedes blackleg, at `vegetative` late blight precedes both, and no other stage admits blackleg. The id appears nowhere else in `src/`.

**Fix:** Give blackleg a distinct pressure channel or stage window, or thread an explicit `persistedProfileId` from a nightly writer into `profileForCropState` so each provisional key can be named.

**Positive regression:** A persisted blackleg id (or a blackleg-only stage) makes `pestEpidemiologyAdvice` and settlement return 360-DD/3,200¢/0.50/0.28.

**Negative regression:** Today a blackleg scenario returns `potato_late_blight` at `vegetative` or `potato_pvy` at `emergence` (source-verified).


### PP2 — High — No engine writer for `field.cropQuality.settledPestProfileId`

**Evidence (source-verified):** `crop-completion.ts:2190-2192` reads `settledPestProfileId` and passes it as `persistedProfileId`, but a `src/`-wide search finds no assignment (only hand-built tests at `tests/unit/engine/finaleng-pest-economics.test.ts:188` and `final-pest-economy.test.ts:143`). `lat.md/precision-agronomy.md:49` claims settlement books the state-derived id. Without a writer the override can never select PVY/blackleg at harvest.

**Fix:** Add a writer in the nightly pest/telemetry path (`agronomy.ts#advanceAgronomy` result patch beside `infectionPressure` at `:1471-1472`) recording the profile id chosen by `profileForCropState`.

**Positive regression:** A field with `cropQuality.settledPestProfileId="potato_pvy"` books that profile's 3,800¢/0.55/0.30 band at harvest.

**Negative regression:** A real season leaves the field undefined, so settlement falls back to insertion-order re-selection (current defect).


### PP3 — High — First-match late blight shadows both provisional profiles with no dedicated persisted pressure channel

**Evidence (source-verified):** `crop-zones.ts:1489` calls `profileForCropState` without provisional/persisted options; `crop-completion.ts:2008-2044` computes potato disease pressure from `potatoBlightProtectantWindow` and `blightPressure` only. The comment at `pests.ts:187-191` explicitly says these two diseases "need a dedicated persisted pressure channel and are not claimed" for grade effects — honest labelling, but the advertised profiles have no live effect on potato state.

**Fix:** Add a provisional-disease pressure channel on `cropStand`/`cropQuality`, select it by id, and have the potato harvest branch apply its own grade/loss factor alongside blight.

**Positive regression:** A seeded PVY outbreak lowers the harvested potato lot value and books 3,800¢/acre via `pestSettlementEconomics`.

**Negative regression:** Today PVY/blackleg pressure has no writer and no reader in potato settlement (current gap).


### PP4 — Medium — `pestObservationAlerts` excludes provisional profiles and omits the stage window

**Evidence (source-verified):** `pests.ts#pestObservationAlerts:377-388` calls `profileForCropState` without `includeProvisional`, so neither PVY nor blackleg can raise a threshold alert; the message at `:398` names pressure and `enablingTool:"spray_field"` but not the numeric economic threshold or `susceptibleStages`.

**Fix:** Pass `includeProvisional:true` or the persisted profile id, and append the selected profile's threshold and stage window to the alert message.

**Positive regression:** An above-threshold PVY read produces `pest:threshold:<field>:potato_pvy` with the stage window and `spray_field`.

**Negative regression:** Today the same read produces no alert or a late-blight alert only.


### PP5 — Medium — Settlement prices a fixed 100,000¢/acre crop value, not the lot's realised value

**Evidence (source-verified):** `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100_000` (`pests.ts:343`) is passed at `crop-completion.ts:2201`; `pestSettlementEconomics`/`pestLossBand` therefore attach a provisional band rather than per-lot economics.

**Fix:** Pass the lot's settled crop value (`crop.base_price × yield`) into `pestSettlementEconomics`, or label the booked figure explicitly as a provisional band.

**Positive regression:** Two potato lots of different realised value price the same pressure differently.

**Negative regression:** Today both price identically at 100,000¢/acre.


### PP6 — Medium — No beneficial organism targets the audited guilds

**Evidence (source-verified):** `BENEFICIAL_PROFILES` (`beneficials.ts:24-57`) targets only `soybean_aphid`, `corn_rootworm`, `gray_leaf_spot`. `cropRelevantBeneficialSuppression`/`beneficialSuppression` are live (`agronomy.ts:441-453`) but return exactly 1 on potato, and `release_beneficials` is refused by `beneficialTargetsCrop` before any charge.

**Fix:** Add a biologically defensible target id for these diseases, or stop advertising `release_beneficials` as an enabling tool on crops with no targeted guild.

**Positive regression:** A paid release targeting PVY lowers `beneficialSuppression` below 1 and raises settled quality.

**Negative regression:** Today a paid release on potato is refused with `INCOMPATIBLE_BENEFICIAL` before any ledger post.


### PP7 — Low — Provisional profile bands are not bound in `PROVISIONAL_REGISTER`

**Evidence (source-verified):** `catalog/provisional.ts#PROVISIONAL_REGISTER` has no rows for `potato_pvy`/`potato_blackleg`; the only provenance is the `provisional?: true` flag (`pests.ts:93-94`) and inline comments. No owner, issue or source-register binding is machine-readable.

**Fix:** Add one register row per id (e.g. `pest-potato-pvy-cost-band`, `pest-potato-blackleg-loss-band`) with owner, issue and source binding.

**Positive regression:** A provenance lookup lists each band with its issue id and source binding.

**Negative regression:** Today the lookup returns nothing.


### PP8 — Low — Advisory-only claim in the prompt is stale for three of five helpers (historical)

**Evidence (historical):** Prompt section 3 says `pestLossBand`, `projectResistanceTrajectory` and `pestTreatmentDecision` have no production callers. Current source disproves this: `pestLossBand` → `pestSettlementEconomics` (`pests.ts:428`) → `crop-completion.ts:2198`; `projectResistanceTrajectory` → `agronomy.ts:333`; `pestTreatmentDecision` → `pests.ts:389` and `field-work-advisory.ts:163`. `lat.md/precision-agronomy.md:45-47` already reflects the live paths. Only `pestDegreeDayPressure`/`pestDailyGrowth` remain dead.

**Fix:** Update the stale prompt/reference text (not source) to name the live call paths; keep the two dead helpers labelled advisory.

**Positive regression:** A reference re-read asserts the live paths and that `pestDegreeDayPressure` still has zero callers.

**Negative regression:** Not a source defect — classified `historical`/stale-reference.



## Now-fixed / resolved items (verified against current source)

Predecessor finding **PF4** claimed the advisory helpers `pestLossBand` and `projectResistanceTrajectory` had no production callers. That claim is **resolved in current source** and is retained only as `historical`/stale-reference, not counted as a current defect:

- `pestLossBand` now prices real harvest settlement via `pests.ts#pestSettlementEconomics:423-442` → `crop-completion.ts:2198`; `lat.md/precision-agronomy.md:45` already reflects this.
- `projectResistanceTrajectory` now seeds season-opening resistance in `agronomy.ts#fieldMoaResistance:333-337` (live via `observe-alerts.ts:1515` and `invariants.ts:500`); `lat.md/precision-agronomy.md:47` already reflects this.
- `pestTreatmentDecision` is live in `pests.ts#pestObservationAlerts:389` and `field-work-advisory.ts#pestEpidemiologyAdvice:163`.

Only `pestDegreeDayPressure` and `pestDailyGrowth` remain genuinely caller-free, which the design doc declares advisory (`lat.md/precision-agronomy.md:45`) and the prompt explicitly treats as a documented gap to expose rather than a defect. `pests.ts` has mtime 2026-11-26 23:06, earlier than the dated pack (2026-11-27 18:45); no later source change to the pest engine was found, so the remaining findings were re-derived and re-verified rather than assumed from the prior report.

## Historical / stale-reference note

Prior checked-in packs under `prompt_results/` are `historical` evidence; where they disagree with current `src/farmbench`, the source is authoritative. This re-run re-derived findings from current source first and only then checked the predecessor pack: the only predecessor claim resolved by later source is the advisory-only status of `pestLossBand`/`projectResistanceTrajectory`/`pestTreatmentDecision` (table above); all other predecessor gaps were re-verified as current and are restated here with exact current line numbers. No source, test, catalog, config, `lat.md/`, prompt or golden artifact was modified; only this folder was rewritten.
