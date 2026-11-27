# Honest advice reader farmer — audit index

**Verdict: CORE GUARANTEE HOLDS, WITH ONE CONFIRMED TRUTH LEAK.**

Lens: `get_advice` must never reveal hidden truth, even indirectly; a published absolute error must not let an agent reconstruct the concealed value. Persona: an AI agent playing a fixed-seed (`--seed 1`) season, calling `get_advice` across every published source, recording accuracy/bias/band and trying to solve for hidden truth. **Method: source-verified only** — no runtime probe was run (`bun` unavailable); every claim cites a live caller chain in current `src/`.

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Sources + tool surfaced |
| 2 Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) | Registered and routed |
| 3 Source catalog | [03-source-catalog.md](03-source-catalog.md) | No truth field published |
| 4 Observation shape | [04-observation-shape.md](04-observation-shape.md) | Truth stripped; band coarse |
| 5 Error reconstruction | [05-error-reconstruction.md](05-error-reconstruction.md) | `value ± band` cannot solve truth |
| 6 Bias and conflict | [06-bias-and-conflict.md](06-bias-and-conflict.md) | Live, no ground truth |
| 7 Settlement check | [07-settlement-check.md](07-settlement-check.md) | Signals bounded; no notice leak |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | One leak: `heatIndex` |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 1 High, 2 Low |

**Design anchors read:** `README.md`, `lat.md/information-programs.md#Advice and rumours`, `lat.md/providers.md#Fidelity and perturbation` (non-test docs only). Sensors, subscriptions and consultations are out of scope except where an advice leak changes them.

**Headline:** `adviceObservation` genuinely strips `truth` and derives `errorBand` from published parameters only. The leak is not in the band — it is in `get_advice`'s own response: for `topic=heat`, `weather.topicData.heatIndex` publishes the exact `dailyWeather(...).tMaxC` that was passed in as `truth`.
