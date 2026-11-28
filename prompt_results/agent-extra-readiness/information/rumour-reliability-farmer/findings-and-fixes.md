# Findings and fixes — rumour reliability (current source)

Severity-ranked. `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

## F1 — MEDIUM: published confidence conflates reliability with a seeded draw

`rumourItem` publishes `confidence = reliability × draw` without the reliability band or draw separately, so an agent cannot weight a rumour by its tag reliability. Probe: `price` tag (band 0.45) delivered confidence `0.01`. [source-verified] [runtime-probed]

- Evidence: `src/farmbench/engine/info-network.ts:165-183,208-232`; `RumourItem` fields at `:185-199`; probe on `seededBriefingRumours('1',0,10,8)[0]`. `lat.md/information-programs.md#Advice and rumours` promises explicit reliability. [committed-artifact]
- Fix: add `readonly reliability: number` and `readonly evidenceStrength: number` to `RumourItem`, publish `confidence = reliability` (or keep composite but expose both factors), and let the briefing show the band.
- Verified fixed? No.

## F2 — LOW: briefing rumours are never marked stale

The delivery call omits `claimDay`, so `rumourItem` defaults `claimDay = observedDay` and `stale = observedDay - claimDay > 2` is always false. [source-verified]

- Evidence: `src/farmbench/tools/registry/observe.ts:318-322` passes only `(seed, yearIndex, day)`; default parameter at `info-network.ts:258`; stale formula at `:229`.
- Fix: seed a per-tag claim lag (e.g., from `uniform(seed,'advice',..., 'claimlag:tag')`) and pass `claimDay = observedDay - lag` so staleness is observable and actionable.
- Verified fixed? No.

## F3 — MEDIUM: knowledge flags reduce advice noise, not a physical risk rate

`knowledgeFlagReduction` is live via `adjustedRiskRate`, but its only consumer is `get_advice` fidelity; no pest, injury, yield or work-order rate is reduced. The "trust/knowledge changes risk" promise is therefore cosmetic with respect to the farm's physical risk. [source-verified]

- Evidence: `src/farmbench/engine/info-network.ts:512-542`; only live caller `src/farmbench/tools/registry/info-advice.ts:445-454`; probe `adjustedRiskRate(1,['grain_rescue_training'])=0.75`. [runtime-probed]
- Fix: apply `adjustedRiskRate` to a real hazard (e.g., resistance/pest roll or safety incident rate) keyed on held flags, or rename the helper to `adviceConfidenceMultiplier` and update the doc so the contract matches behavior.
- Verified fixed? No — live consumer exists, physical effect absent.

## Now-fixed items (previous suspected seams resolved against current source)

- **Rumours are delivered:** `seededBriefingRumours` live in `observe.ts:318-322`; probe 7 deterministic items. [runtime-probed]
- **Reliability/TruthRate helpers are live:** `RUMOUR_RELIABILITY` → `rumourReliability` → `rumourItem`; `rumourTruthRate` → `rumourItem` (`info-network.ts:147-153,176-183,221-230`). [source-verified]
- **Event flags are persisted:** `attend_event` writes `info.knowledgeFlags` (`info-events.ts:50-79`). [source-verified]
- **`knowledgeFlagReduction` is not export-only:** live caller in `get_advice` fidelity (`info-advice.ts:452`). [source-verified]
- **Tools registered/routed:** `get_observation` (`registry.ts:125`) and `attend_event` via `infoEconomyToolEntries` (`registry.ts:136`). [source-verified]
