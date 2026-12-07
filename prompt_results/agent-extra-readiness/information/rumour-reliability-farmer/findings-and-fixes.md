# Findings and fixes

Ranked Critical / High / Medium / Low. Every finding cites a file/symbol pair with its live-caller chain. No dispatcher probe is authorized; evidence is source-verified.

## F1 — Medium — Knowledge flags never change a risk rate or work order, only advice fidelity

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts#adjustedRiskRate` (called at `src/farmbench/tools/registry/info-advice.ts:565`); `#knowledgeFlagReduction` (only caller is `adjustedRiskRate`); `attend_event` description `src/farmbench/tools/registry/info-events.ts:32`.
- Why: The event tool tells the agent the flag "reduces the relevant risk rate", but the sole live call is `adjustedRiskRate(1, flags)` used as an observation-fidelity factor on `get_advice`. No work-order, pest, frost, insurance or scheduler path reads the flags. The promised risk effect does not exist.
- Exact fix: either (a) wire held flags into the actual risk consumers (e.g. pest/weed pressure or frost gate in the work-order path) via `adjustedRiskRate(baseRate, flags)`, or (b) change the `attend_event` description and `lat.md` wording to "tightens advice observation fidelity". Prefer (a) if the flag is meant to pay back its fee.
- Positive regression scenario: with a flag held, a seeded pest/frost work-order gate yields a strictly lower risk rate than without it, and the advice band is also narrower.
- Negative regression scenario: without the flag the risk rate is unchanged, and buying advice without attending an event still works.

## F2 — Medium — `evidenceStrength` is a raw uniform draw presented as evidence

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts#rumourTruthRate` (`:149-154`), used by `#rumourItem` (`:236`); fields at `:240-242`.
- Why: `rumourTruthRate(seedRumour)` only clamps its argument to 0..1. `evidenceStrength` equals that draw and `confidence = reliability * draw`. An agent reading `evidenceStrength` as a calibrated truth probability is misled; it is a random number.
- Exact fix: either compute `evidenceStrength` from a real signal (e.g. number of corroborating closes or age of the claim) or rename it to `seededDraw` and document that only `reliability` is calibrated. Keep `confidence` derived from the published band alone if no evidence exists.
- Positive regression scenario: same seed/day always yields the same items, and the documented meaning of each field matches its value.
- Negative regression scenario: price claims still attach only when two closes exist, and `stateChange` stays `false`.

## F3 — Low — No tool or decision path consumes a rumour

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts#seededBriefingRumours`, delivered at `src/farmbench/tools/registry/observe.ts:347`; no consumer of `RumourItem` ids elsewhere.
- Why: Rumours are intentionally observations, but the lens asks whether the trust signal changes decisions. The agent can only reason over the text; nothing in the engine weights a rumour.
- Exact fix: if a decision effect is intended, have a market or work-order tool accept a rumour reference and apply a bounded adjustment; otherwise document rumours as pure briefing colour so no economic value is assumed.
- Positive regression scenario: a rumour reference can alter a bounded decision, or the docs explicitly state no economic effect.
- Negative regression scenario: rumour generation still never mutates the farm.

## F4 — Low — `rumourTruthRate` name and parameter imply a measured rate

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts#rumourTruthRate` (`:149`).
- Why: The parameter is named `seedRumour` and the function is named as if it returns a truth rate; it is an identity clamp.
- Exact fix: rename to `clampRumourDraw` (and update the two call sites `:236`, `:295`) or implement an actual rate from historical rumour accuracy.
- Positive regression scenario: the name matches the behaviour.
- Negative regression scenario: rumour items are unchanged.
