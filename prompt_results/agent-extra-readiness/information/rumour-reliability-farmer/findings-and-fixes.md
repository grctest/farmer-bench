# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — MEDIUM: knowledge flags never change a risk rate or a work order

- Where: `src/farmbench/engine/info-network.ts#knowledgeFlagReduction` → `#adjustedRiskRate` → `src/farmbench/tools/registry/info-advice.ts` line ~567 (advice fidelity only).
- Chain: `attend_event` (`src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries`) persists `knowledgeFlags` → `get_advice` folds `adjustedRiskRate(1, flags)` into `fidelityMultiplier` → `adviceObservation` → bounded sale multiplier / storm-frost gates.
- Why it matters: the `attend_event` description promises a reduced "relevant risk rate", but no pest, machinery, weather, work-order or finance gate reads flags. The fee (2,500–9,000 cents) buys a precision change that `adviceObservation`'s 0.25-unit band rounding can erase.
- Fix: either wire the flags into the risk authorities they name (e.g. `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`, `src/farmbench/engine/safety-system.ts#safetyIncidentRate`, `src/farmbench/engine/pests.ts#pestPressureComponents`) through `adjustedRiskRate`, or change the description and `information-programs.md` to "tightens paid-advice precision only" and make the effect observable (do not round the band away).

## F2 — MEDIUM: rumours are observation-only with no consumer and no track record

- Where: `src/farmbench/engine/info-network.ts#seededBriefingRumours` is consumed only by `src/farmbench/tools/registry/observe.ts` line ~351 and `townBoardRumours` (`src/_elysia/app/src/sessions/observation.ts` line ~3077). `RumourItem.stateChange` is `false` and `TownBoardRumour.trackRecord` is `'not-recorded'`.
- Why it matters: the trust band can never be validated or updated, so "reliability" is a static prior. No work order, gate or settlement reads a rumour.
- Fix: persist a bounded rumour outcome record (claim vs realized close/direction) and publish a rolling hit rate, or label the band explicitly as unvalidated prior in the tool output. If a rumour is meant to steer a decision, name one consumer (e.g. a seeded elevator-queue or contractor-availability modifier) instead of text alone.

## F3 — LOW: deprecated `rumourTruthRate` is export-only

- Where: `src/farmbench/engine/info-network.ts#rumourTruthRate` (alias of `clampRumourDraw`), referenced only from `src/farmbench/public/engine.ts`, `public/engine-misc.ts` and `api-manifest.json`.
- Fix: delete it (the documented name is `clampRumourDraw`) or keep it with an explicit `@deprecated` public-API note and a test; a public alias with no caller is dead surface.

## F4 — LOW: `confidence` conflates the published band with a seeded draw

- Where: `src/farmbench/engine/info-network.ts#rumourItem` sets `confidence = reliability * draw` and also publishes `evidenceStrength = draw`.
- Why it matters: an agent reading `confidence` as calibration is misled; the band alone is the calibrated field (`calibratedReliability`).
- Fix: publish `confidence` as the band (or a band-qualified label) and keep the draw only under `evidenceStrength`, or rename it `bandScaledDraw`.

## F5 — LOW: description overstates event effects

- Where: `src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries` description: "grants a permanent knowledge flag that reduces the relevant risk rate."
- Fix: align with `KnowledgeFlagReadout.appliesTo: 'advice-fidelity'` (see F1).
