# Stage 1 — Orientation

Do `buildObservation` and the info reads surface available subscriptions and their enabling subscribe tool?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Available subscriptions listed in observation | Yes | `src/farmbench/engine/observe.ts:3043-3049` |
| Active subscription ids and coverage | Yes | `observe.ts:3030-3042` |
| Combined noise multiplier | Yes | `observe.ts:3036-3039` |
| `subscribe` named as enabling tool in observation | **No** (Low, F3) | `observe.ts:3073` sets `enablingTool: 'get_advice'` only |
| `subscribe` priced with enabling tool | Yes | `src/farmbench/tools/registry/info-value.ts:164-170` |
| Renewal pointer when expired | Yes | `src/farmbench/tools/registry/info-advice.ts:407-430` |

## Trace

- Tool/schema: `get_observation` (`observe.ts:320`), `get_info_value` (`info-value.ts:46`).
- Registration/availability: `infoEconomyToolEntries` merged at `src/farmbench/tools/registry.ts:141`.
- Handler: `subscriptionNoiseMultiplier` over active records (`observe.ts:3036`).
- Observation/alert: catalog and coverage published.
- Evidence class: source-verified.

Verdict: Mostly functional; the subscribe tool is discoverable via `get_info_value` and the advice read, not the status view.
