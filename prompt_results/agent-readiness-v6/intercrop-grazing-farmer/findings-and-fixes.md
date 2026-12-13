# Findings and fixes - intercrop-grazing farmer

Ranked, source-verified against current source. No runtime probe.

Counts: **Critical 1, High 0, Medium 0, Low 3**.

Prior ids (C-60-1, M-60-1, L-60-1r) were historical hints. M-60-1 re-derives as **resolved** (`cover_ready` alert with `terminate_intercrop`, published by observation). C-60-1 does **not reproduce**: `terminate_intercrop` needs no work order while a companion is active (`src/farmbench/tools/registry/intercropping.ts:103-125`).

---

## F-60-01 - Grazing feed and manure credit scale with field hectares instead of herd intake, minting NAV (Critical)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/intercropping.ts#grazeCoverCrop` (`:337-340` cap, `:379-408` credit); NAV read `src/farmbench/engine/scoring.ts:795-812`.
- Why: `consumedKgHa = min(forageKgHa - 800, FORAGE_KG_PER_HEAD_DAY * head * days)` mixes units - the second term is a per-head-day *total* in kg (`lat.md/crops.md` states 25 kg per head-day) but is used as a kg/ha density. Then `addedFeedKg = consumedKgHa * areaHa` converts it back to kg, so the feed credited is `25 * head * days * areaHa` instead of `25 * head * days`. For a 40-acre field (16.19 ha), 10 head over 2 days credits 8,095 kg = 242,850 cents of feed reserve for a 200-cent labour charge, and `feedReserveValueCents` is summed into the NAV inventory bucket. The bout repeats (8-record cap, 21-day rest) and refreshes on every new companion planting.
- Exact fix: compute intake in total kg - `const intakeKg = Math.min((forageKgHa - MIN_COVER_FORAGE_KG_HA) * areaHa, FORAGE_KG_PER_HEAD_DAY * head * days)` - then set `consumedKgHa = intakeKg / areaHa` for the paddock, use `intakeKg` for `addedFeedKg`, and scale manure by the same intake.
- Positive regression: 10 head grazing 2 days on a 40-acre field credits at most 500 kg of feed (15,000 cents), not 8,095 kg.
- Negative regression: a 1-hectare field credits exactly the old number (the two formulas coincide at `areaHa = 1`), and the rest/floor refusals are unchanged.

## F-60-02 - Companion termination uses a second nitrogen-credit authority and skips rye immobilization (Low)

- Evidence class: source-verified.
- Exact location: `intercropping.ts#terminateIntercrop` (`:463-480`) versus `src/farmbench/engine/crop-operations.ts:1480` (`coverCropNitrogenCredit`) and `src/farmbench/engine/nutrient-recommendations.ts:656` (`cerealRyeImmobilizationPenaltyLbAc`).
- Why: the companion path banks a flat `INTERCROP_PROFILES[].nitrogenCreditKgHa`, while standard cover termination derives N from biomass × concentration; a cereal-rye companion also never carries the immobilization gross-up that the recommendation path applies. The same field can therefore get different N for the same biomass depending on which termination verb was used.
- Exact fix: route companion termination through `coverCropNitrogenCredit` (with the profile as a fallback floor) and record the residue fate so the rye penalty is applied consistently.
- Positive regression: terminating a cereal-rye companion with high biomass applies the immobilization penalty in the next corn N recommendation.
- Negative regression: clover termination still banks its published credit and residue.

## F-60-03 - Grazed manure nitrogen uses a hardcoded 2% instead of the shared manure nutrient authority (Low)

- Evidence class: source-verified.
- Exact location: `intercropping.ts:382-387` versus `src/farmbench/engine/manure-application.ts#calculateManureNutrients` and `#MANURE_PROFILE_BANDS`.
- Why: grazing manure is converted to N with a literal `0.02` while every other manure path uses the species profile bands and first-year availability. The field N credit and the herd manure mass therefore do not share one authority and can drift.
- Exact fix: convert `manureKgHa` through `calculateManureNutrients` with the grazing species' profile (or a documented pasture profile) instead of the literal.
- Positive regression: the same manure mass gives the same N as the manure-application path for the same species.
- Negative regression: zero manure adds zero N and no ledger entry.

## F-60-04 - `get_intercrop_status` returns only an alert count, not the alerts (Low, prior L-60-1r)

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/intercropping.ts:188`.
- Why: the status tool reports `alerts: intercropAlerts(state).length`, so an agent must call `get_observation` to learn which field needs planting, grazing or termination, even though the same engine helper is available.
- Exact fix: return the alert rows (id, message, severity, enabling tool) instead of the count.
- Positive regression: a field below the graze floor shows the `get_intercrop_status`-enabled row in the status payload.
- Negative regression: no companion means an empty alert list and the same field rows.

---

## Not filed (checked and cleared)

- One active companion per field, priced seed from the profile, no caller forage/credit argument, 21-day rest with year-aware math, ruminant/head gates, 800 kg/ha graze floor, 8-record cap, one-time termination at 30 days, residue/forage removal, competition ending at day 60 with a live agronomy caller, and alert enabling tools: source-verified as wired.
- `manureHandlingEconomics` has a live read caller (`registry-livestock.ts:3129`); it is an advisory read, not a settlement authority.
