# Verification — potato_pvy / potato_blackleg (provisional) (pest-07-potato-provisional-diseases.md)

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

## Symbol / claim checks performed

- **`PEST_PROFILES` key present with published bands:** `pests.ts#PEST_PROFILES` — present (README table) (**source-verified**).
- **Single profile authority:** `pests.ts#profileForCropState` — present; excludes provisional, insertion-order tie-break (**source-verified**).
- **Persisted settlement id writer:** `crop-completion.ts settledPestProfileId` — absent in `src/` (tests only) (**source-verified**).
- **Weather pressure math:** `pests.ts#diseaseInfectionPressure / #leafWetnessHours / #pestDegreeDaysForDay` — present and bounded (**source-verified**).
- **Advisory helper callers:** `pests.ts#pestDegreeDayPressure / #pestDailyGrowth` — zero callers (**source-verified**).
- **Live resistance path:** `application-constraints.ts#resistanceFactorAfterSpray` — present; live at spatial-nutrients-spray-health.ts:861 (**source-verified**).
- **Live settlement path:** `crop-completion.ts disease branches` — dry_bean present; potato provisional absent; sunflower absent (**source-verified**).

## Evidence-class accounting

| Class | Used here | Notes |
|---|---|---|
| source-verified | Yes | Direct reads of current `src/farmbench` and `lat.md/`; exact symbols and line numbers recorded in stage docs. |
| committed-artifact | Context only | Checked-in tests/docs are dated evidence, never proof of today's runtime. |
| runtime-probed | **No** | No `bun test`, no full check chain, no live provider and no fixed-seed dispatcher probe was run (no operator authorization). |
| historical | Yes, explicitly labelled | Prior audit packs were read for finding-ID continuity only. |

## Constraints honoured

- Wrote only to this prompt's Deliverables folder; no source, test, config, `lat.md/`, golden/reference artifact or other audit folder was modified.
- No `plans/` or `deferred/` file was used to establish current status.
- Arithmetic is source-derived only; no claim of runtime success is made.
