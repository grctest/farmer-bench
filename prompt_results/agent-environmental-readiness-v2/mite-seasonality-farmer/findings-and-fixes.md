# Findings and fixes — mite-seasonality farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** The profitable seasonal-treatment lens, withdrawal guard, seasonal mite gain and treatment efficacy are resolved. Two medium findings remain: the mite alert fires all summer at any load and the quality tool omits seasonality.

## Open findings (2)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F39-02 | MEDIUM | Mite alert fires all summer at any mite load (season-only clause) | `[runtime-probed]` + `[source-verified]` | `engine/bees.ts:771-780`; `engine/apiary-quality.ts#varroaSeasonFactor:87-99` |
| F39-03 | MEDIUM | Treatment-season perception split across tools | `[source-verified]` | `tools/registry/foundation.ts:609-663`; `engine/observe.ts:1005-1046` |

### F39-02 — MEDIUM — Alert signal lost in warm months

`apiaryAlerts` pushes a mite alert when `miteLevel > 0.25 || varroaSeasonFactor(day) >= 0.7`. Probe: `varroaSeasonFactor(190) = 1`, ≥0.7 across warm months, so every colony is alerted regardless of infestation.
**Fix:** gate on actual `miteLevel`/trend or `miteDynamics.predictedThresholdDay`, using the season factor only to scale severity.
**Regression scenarios:** positive — a low-mite colony in July gets no mite alert; negative — every colony is alerted from the season factor alone.

### F39-03 — MEDIUM — Seasonality absent from quality tool

`foundation.ts#apiaryQuality` returns `miteLevel` but not `varroaSeasonFactor`/`miteDynamics` that `ApiaryObservation` carries.
**Fix:** add both to the quality row via the same helper.
**Regression scenarios:** positive — the status tool shows seasonal treatment pressure; negative — the agent must query observation to see seasonality.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| No profitable seasonal-treatment season | RESOLVED `[committed-artifact]` | `lotLens('mite-seasonality-farmer','treated','mite-loaded')` at `lifecycle-drivers-environmental.ts:898` |
| Sale-block/56-day withdrawal date not surfaced | RESOLVED `[source-verified]` | `get_bee_treatment_guard` (`tools/livestock/bees.ts`) reports withdrawal/hold/standing |
| Mites flat/cosmetic | RESOLVED `[runtime-probed]` | `varroaSeasonFactor` × `MITE_SEASONAL_GAIN=26` wired (`bees.ts`); day190=1 vs day1≈0.081 |
| Treatment efficacy/withdrawal | RESOLVED `[source-verified]` | `manageBeesTreat` + cumulative tick efficacy (`registry-livestock-bees-actions.ts`, `bees.ts`) |
| Forced condemnation/standing | RESOLVED `[runtime-probed]` | `condemns=true`, `standingHit=5`; sale blocks across outlets |

## Evidence chain (no fix needed)

Catalog mite fields live; `beeFeed`/colony health feedback live; condemned/held lots blocked at harvest; clean honey settles via grade/buyer band. No live provider or full suite was run.
