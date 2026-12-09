# Findings and fixes

Ranked Critical / High / Medium / Low. Every finding cites a file/symbol pair with its live-caller chain. No dispatcher probe is authorized; evidence is source-verified.

## F1 — Medium — Knowledge flags never change a risk rate or work order, only advice fidelity

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts#adjustedRiskRate` (called at `src/farmbench/tools/registry/info-advice.ts:565`); `#knowledgeFlagReduction` (only caller is `adjustedRiskRate`); `attend_event` description `src/farmbench/tools/registry/info-events.ts:32`.
- Why: The event tool tells the agent the flag "reduces the relevant risk rate", but the sole live call is `adjustedRiskRate(1, flags)` used as an observation-fidelity factor on `get_advice`. No work-order, pest, frost, insurance or scheduler path reads the flags. The promised risk effect does not exist.
- Exact fix: either (a) wire held flags into the actual risk consumers (e.g. pest/weed pressure or frost gate in the work-order path) via `adjustedRiskRate(baseRate, flags)`, or (b) change the `attend_event` description and `lat.md` wording to "tightens advice observation fidelity". Prefer (a) if the flag is meant to pay back its fee.
- Improved fix: do (b) first (it is a one-line description correction at `info-events.ts:32`), and if (a) is pursued, pick exactly one named consumer and multiply its base rate once - `adjustedRiskRate` compounds every held flag, so wiring it into a shared risk helper would silently stack all five events and could suppress a genuine pest/frost alert. Keep advice fidelity as a separate, documented multiplier rather than reusing the same function for both meanings.
- Positive regression scenario: with a flag held, a seeded pest/frost work-order gate yields a strictly lower risk rate than without it, and the advice band is also narrower.
- Negative regression scenario: without the flag the risk rate is unchanged, and buying advice without attending an event still works.

## F2 — Medium — `evidenceStrength` is a raw uniform draw presented as evidence

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts#rumourTruthRate` (`:149-154`), used by `#rumourItem` (`:236`); fields at `:240-242`.
- Why: `rumourTruthRate(seedRumour)` only clamps its argument to 0..1. `evidenceStrength` equals that draw and `confidence = reliability * draw`. An agent reading `evidenceStrength` as a calibrated truth probability is misled; it is a random number.
- Exact fix: either compute `evidenceStrength` from a real signal (e.g. number of corroborating closes or age of the claim) or rename it to `seededDraw` and document that only `reliability` is calibrated. Keep `confidence` derived from the published band alone if no evidence exists.
- Improved fix: `evidenceStrength` is part of the public `RumourItem` contract (`src/farmbench/public/engine.ts:192`, `engine-misc.ts:77`), so a hard rename is a breaking type change. Keep the field, correct its doc comment to say it is the seeded uniform draw, and add `calibratedReliability` (or make `confidence` the only trust field the agent is told to use) rather than swapping the meaning of an existing name. If a true evidence signal is added later, publish it under a new field.
- Positive regression scenario: same seed/day always yields the same items, and the documented meaning of each field matches its value.
- Negative regression scenario: price claims still attach only when two closes exist, and `stateChange` stays `false`.

## F3 — Low — No tool or decision path consumes a rumour

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts#seededBriefingRumours`, delivered at `src/farmbench/tools/registry/observe.ts:347`; no consumer of `RumourItem` ids elsewhere.
- Why: Rumours are intentionally observations, but the lens asks whether the trust signal changes decisions. The agent can only reason over the text; nothing in the engine weights a rumour.
- Exact fix: if a decision effect is intended, have a market or work-order tool accept a rumour reference and apply a bounded adjustment; otherwise document rumours as pure briefing colour so no economic value is assumed.
- Improved fix: if a rumour reference is accepted, resolve it by regenerating the day's seeded rumour set from the run seed and matching the id/index - never accept caller-supplied direction, claim day or subject. Otherwise the "bounded adjustment" becomes a caller-trust path worse than the current no-op.
- Positive regression scenario: a rumour reference can alter a bounded decision, or the docs explicitly state no economic effect.
- Negative regression scenario: rumour generation still never mutates the farm.

## F4 (Low, source-verified) — `rumourTruthRate` name and parameter imply a measured rate (call sites corrected)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts#rumourTruthRate` (`:149`).
- Why: The parameter is named `seedRumour` and the function is named as if it returns a truth rate; it is an identity clamp. It has exactly one caller, `rumourItem` (`:236`); the `:295` cited in the original fix is `rumourReliability('price')`, a different function.
- Exact fix: rename to `clampRumourDraw` (and update the two call sites `:236`, `:295`) or implement an actual rate from historical rumour accuracy.
- Improved fix: rename and update the single caller `:236` (plus the public re-exports in `src/farmbench/public/engine.ts:773` and `engine-misc.ts:91` and the `api-manifest.json` entry); `:295` calls `rumourReliability` and must not be touched.
- Positive regression scenario: the name matches the behaviour.
- Negative regression scenario: rumour items are unchanged.

## Enhancement pass summary

| Finding | Original | Disposition | Fix assessment |
|---|---|---|---|
| F1 | Medium | Confirmed (re-verified `info-network.ts:647-658`; `info-advice.ts:565`; `info-events.ts:32`) | Needs improvement (one named consumer; flags compound) |
| F2 | Medium | Confirmed (re-verified `info-network.ts:149-154`, `:236`, `:240-242`) | Needs improvement (public field rename is breaking) |
| F3 | Low | Confirmed (re-verified `info-network.ts:335-382`; delivery `observe.ts:347-353`) | Needs improvement (rumour reference must be state-resolved) |
| F4 | Low | Corrected: `rumourTruthRate` has one caller (`:236`); `:295` is `rumourReliability` | Needs improvement (corrected call sites) |

Counts: confirmed 3, corrected 1, invalidated 0, new 0. Evidence classes: all source-verified; runtime not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F1 | Medium | OPEN | `engine/info-network.ts:647-658`; sole live call is advice fidelity at `tools/registry/info-advice.ts:565`; `attend_event` still promises risk reduction at `tools/registry/info-events.ts:32` |
| F2 | Medium | OPEN | `engine/info-network.ts:149-154`, `:236`, `:240-242` - `evidenceStrength` is still the clamped draw, not calibrated evidence |
| F3 | Low | BY-DESIGN | `src/farmbench/engine/info-network.ts:186-187` (rumour is "an observation, never a state change"); `lat.md/information-programs.md` §Advice and rumours ("rumour generation never mutates the farm") |
| F4 | Low | OPEN | `engine/info-network.ts:148-154` still named/parameterized as a measured rate; single caller `:236` |
<!-- closure-pass:end -->
