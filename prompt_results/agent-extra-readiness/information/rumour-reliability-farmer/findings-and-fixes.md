# Findings and fixes

Severity-ranked under the narrow lens: *rumours carry a usable trust signal and event knowledge flags actually change decisions*. All findings are **source-verified** in this checkout with a live-caller chain or a grep-verified absence of one. No tests were run and no fixed-seed dispatcher probe was executed (operator instruction); runtime behavior was not re-probed, so conclusions rest on static file/symbol evidence.

## F1 — HIGH: event knowledge flags never change a risk rate or a work order

- **Where:** `src/farmbench/engine/info-network.ts#knowledgeFlagReduction` (lines 626–642) → `#adjustedRiskRate` (644–656) → `src/farmbench/tools/registry/info-advice.ts#get_advice.invoke` (line 567, the only live consumer) → `adviceObservation` (598–603).
- **Live-caller chain:** `src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries` → `attend_event.invoke` persists `knowledgeFlags` (101–109) → `get_advice` folds `adjustedRiskRate(1, flags)` into `fidelityMultiplier` (557–569) → `adviceObservation` → (narrow decision channel) `market-advice.ts#adviceSalePriceMultiplier` (521–531) bounded to `ADVICE_SALE_PRICE_CAP_BPS` = 100 bps.
- **Why it matters:** `attend_event`'s description promises "a permanent knowledge flag that reduces the relevant risk rate" (`info-events.ts` line 32), but `KnowledgeFlagReadout.appliesTo` is the literal `'advice-fidelity'` and its doc comment says "no field risk rate is adjusted by them" (`info-network.ts` lines 658–669). `crop-kill-gates.ts#evaluateCropKillGates`, `safety-system.ts#safetyIncidentRate` and `agronomy.ts#pestPressureComponents` take no flags. The agent pays 2,500–9,000¢ plus 1–4 owner hours for advice precision; the only settled effect is a ≤1% advice-led spot-sale nudge, and `adviceObservation`'s 0.25-unit bucket rounding (line 458) can hide the band benefit.
- **Fix:** either pass `adjustedRiskRate(base, heldFlags)` into the three named risk authorities and publish the changed rate via `KnowledgeFlagReadout.appliesTo`; **or** change `info-events.ts` line 32 and `lat.md/information-programs.md` line 13 to say "tightens paid-advice fidelity only; does not reduce a field risk rate" and add `errorBandBeforeFlag`/`AfterFlag` to `get_advice` result data so the purchase is observable.

## F2 — HIGH: no rumour drives a decision, and no trust signal can be validated

- **Where:** `src/farmbench/engine/info-network.ts#seededBriefingRumours` (346–393) → live caller `src/farmbench/tools/registry/observe.ts#get_observation.invoke` (line 351) → `data.rumours`; second projection `info-network.ts#townBoardRumours` (761–788) → `src/_elysia/app/src/sessions/observation.ts` (3790). `RumourItem.stateChange` is `false` (line 213); `TownBoardRumour.trackRecord` is `'not-recorded'` (line 747).
- **Why it matters:** the reliability tag and `confidence` are published but no work order, gate, sale, insurance or settlement reader consumes them (grep-verified over `src/farmbench`). The grounded price claim is drawn with probability `rumourReliability('price')` = 0.45 (line 306) but no counterparty accepts it. `info.rumours` is never incremented: `info-common.ts#readInfo` defaults to `{ rumours: 0 }` (line 19) and `info-economy.ts#informationNetworkSnapshot` only echoes it (line 148). The trust signal is a static prior with no feedback loop — cosmetic under this lens.
- **Fix:** persist a bounded rumour ledger (`rumours` count + `rumourHistory` keyed `rumour:${year}:${day}:${tag}`), record realized direction from `market.closeHistory` on/after `claimDay`, publish a rolling hit rate, and name one decision consumer (e.g. a reliability-weighted bounded `signalRef` for `sell_spot`, or a seeded `elevator_queue`/`contractor_availability` modifier). If no consumer is intended, label the band "unvalidated prior, no decision effect" in `get_observation` output.

## F3 — MEDIUM: `rumourTruthRate` is a deprecated, export-only alias

- **Where:** `src/farmbench/engine/info-network.ts#rumourTruthRate` (lines 145–157) = `clampRumourDraw` with `@deprecated`. Grep-verified references: only `src/farmbench/public/engine.ts`, `public/engine-misc.ts`, `api-manifest.json`. No internal caller.
- **Why it matters:** `lat.md/information-programs.md` line 13 says this symbol "sets truth frequency", but the price-claim truth frequency is actually `rumourReliability('price')` inside `seededPriceRumourClaim` (line 306). A published helper with no caller is dead API surface that misrepresents the mechanic.
- **Fix:** delete the alias, or point it at a real consumer-facing helper and wire that helper into `seededPriceRumourClaim`; correct `lat.md/information-programs.md` line 13 either way.

## F4 — MEDIUM: reliability band is published but never consulted by a decision; `confidence` conflates band and draw

- **Where:** `src/farmbench/engine/info-network.ts#RUMOUR_RELIABILITY` (169–178), `#rumourReliability` (180–187), `#rumourItem` (232–259). `confidence = round(reliability * draw, 2)` (line 250), `evidenceStrength = draw` (line 253), `calibratedReliability = reliability` (line 252).
- **Why it matters:** the band is read only to produce posted text (`seededPriceRumourClaim` line 306) and to compute `confidence`; no tool weights a decision by it. `confidence` multiplies a calibrated prior by a seeded "reproducibility key, not calibrated evidence" (comment lines 199–203), inviting an agent to treat a draw as calibration. The band can never be graded because `trackRecord` is `'not-recorded'`.
- **Fix:** rename `confidence` to `bandScaledDraw` (or set it to the band and keep the draw solely in `evidenceStrength`); add a decision consumer that reads `calibratedReliability` (F2 fix); publish a track record so the band can be checked.

## F5 — LOW: rumours are absent from `buildObservation` and the agent prompt; all rows have one speaker

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` (info slice at 4112–4221, `info` appended at 4356) has no `rumours` key; rumours are appended only in `src/farmbench/tools/registry/observe.ts#get_observation.invoke` (line 351) and `src/_elysia/app/src/sessions/observation.ts` (3790). `src/farmbench/providers/prompt.ts#buildDayPrompt` uses `cachedObservation(...)` (523–543) and contains no `rumour` reference (grep-verified). `seededBriefingRumours` calls `rumourItem` without a `sourceTag` (370–375), so all seven rows default to `neighbour_coffee` (`rumourItem` line 237).
- **Why it matters:** the agent's text context does not match the tool view the docs describe; a text-only agent must proactively call `get_observation` to learn a rumour exists. The "multiple speakers disagree" experience is unreachable through the live path.
- **Fix:** add `rumours` to `buildObservation` and drop the separate append in `get_observation`; pass a per-tag `sourceTag` from `BRIEFING_RUMOUR_TAGS` so the town board can show multiple voices.

## F6 — LOW: `info` slice is advisory-only with no flag counterfactual

- **Where:** `src/farmbench/engine/observe.ts#ADVISORY_PROJECTION_BASIS` (887–892) and the `info` slice (2881–2904, 4114–4221) carry `settlementInput: false`; `get_advice` publishes `observationFidelity` (line 773) but not pre/post flag bands; `lat.md/information-programs.md#Sensors and subscriptions` line 27 confirms the slice is "reading material for the next call, never a sale or settlement input."
- **Why it matters:** even the one honest flag effect cannot be measured across a season: the band is coarsely rounded and no before/after value is published, so an agent cannot tell whether the fee bought anything.
- **Fix:** publish `errorBandBeforeFlag` and `errorBandAfterFlag` (and, for price signals, a bounded sale multiplier with/without flag) in `get_advice` result data; keep `settlementInput: false` on the advisory slice.

## Resolved since prior audit

The prior report in this folder (`findings-and-fixes.md`, README claiming "READY-WITH-GAPS") is treated as a historical lead only. This re-run re-derived every conclusion from the current source. **No prior finding was resolved.** Status of each prior item against the current checkout:

| Prior item | Current status | Evidence |
|---|---|---|
| F1 flags only tighten advice precision | **Still open** (re-ranked HIGH, was MEDIUM) | `info-advice.ts:567`, `info-network.ts:626–669`; no risk authority reads flags |
| F2 rumours observation-only, no track record | **Still open** (re-ranked HIGH) | `info-network.ts:213,747`; only callers `observe.ts:351` / `townBoardRumours` |
| F3 `rumourTruthRate` export-only | **Still open** | alias at `info-network.ts:145–157`; only barrel/manifest references |
| F4 `confidence` conflates band with draw | **Still open** | `rumourItem` lines 250–253 |
| F5 event description overstates effect | **Still open** | `info-events.ts:32` vs `appliesTo: 'advice-fidelity'` |
| Prior `info.rumours` never incremented | **Still open** | `info-common.ts:19`, `info-economy.ts:148` |

New in this audit: F5 (rumours missing from `buildObservation`/day prompt, single-speaker rows) and F6 (missing flag counterfactual/before-after band) are made explicit as findings; the earlier README verdict is revised to **NOT READY** because the two headline guarantees of this lens fail at the decision stage. The suspected "export-only with no live caller" seam is **partly resolved in code** — `knowledgeFlagReduction` does have a live caller (`get_advice`), but its effect remains advice-fidelity only, so the underlying concern stands.

## Evidence summary

- Every finding cites a `file#symbol` pair with its live-caller chain, or a grep-verified absence of a caller; no fixed-seed dispatcher probe is claimed.
- Design intent cited from `lat.md/information-programs.md#Advice and rumours`, `tool-plumbing.md#Information economy`, `tool-catalog.md#Observation and memory`, `state-model.md`, `simulation.md#Determinism`, `public-api.md#API surface`, `web-client.md`.
- Operator constraints honoured: no test/harness run, no live provider/LLM API, no subagents, no source/config/doc modifications outside this report folder.
