# Stage: proxy lanes

Design intent: `lat.md/v6-remediation.md#Evidence and counterfactual lanes` says `proxy:true` lanes are evidence only, with explicit non-NAV status. The prompt asks that with no proxied seam transform, each `proxy:true` lane delta is zero.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `REAL_TOOL_PERSONA_LENSES` is consumed by the validation harness (`src/farmbench/validity/persona-lanes.ts:61-131`). |
| Reachable | Yes | harness-only; not an agent tool. |
| Executed | Yes | lanes run `end_phase` for `PERSONA_LANE_HORIZON_DAYS = 90` (`:44`, `:139-170`). |
| Effective | Contaminated | the measured delta comes from the seeded lot value, not the named seam (F-M1). |
| Observable/recoverable | Yes | `directValueSeamProblems` reports lane problems (`:196-223`). |
| Settled/durable | Yes | committed baseline records `proxy: true` entries (`docs/reference/scripted-year-baseline.json:1437-1497`). |
| Repeatable/economical | Yes | seeds `'1'..'4'` (`:225`). |

## Per-stage trace

- **Lane construction:** `personaLotLane(id, family, seam, carefulValueCents, controlValueCents)` builds a `proxy: true` lane whose transform injects `CF-PERSONA-LOT` with 100 bu of corn valued at the arm's chosen figure (`src/farmbench/validity/persona-lanes.ts:139-170`).
- **Steps:** only `end_phase` with empty args (`:169`), so no tool prices the seam.
- **Seam examples:** `herd.gainPerKgFeed`, `livestock.welfareBand`, `machinery.condition`, `forecast.forecastCalibrationReport` (`:61-131`) are named but never exercised.
- **Gate:** `directValueSeamProblems` checks that the seam starts with a state-derived anchor (`:183-194`) and that steps do not pass caller-authority price keys (`:211-221`); it does not check that the transform reads state, so the injected `valueCents` passes.
- **Committed evidence:** baseline proxy rows carry nonzero deltas (e.g. `59-florist-direct-bunch-farmer` `deltaCents: 7947`, `65-oilseed-sunflower-buyer-farmer` `deltaCents: 13948`) with `"proxy": true` (`docs/reference/scripted-year-baseline.json:1435-1497`).
- **Ledger/NAV:** the harness delta is a measurement, not a game NAV write.
- **Source symbol:** `src/farmbench/validity/persona-lanes.ts#personaLotLane`, `#directValueSeamProblems`.
- **Evidence class:** source-verified + committed-artifact.

## Notes

A proxy lane's delta is not zero and is not zero by construction: the seeded lot also spoils/marks over the horizon, so the honest assertion is that the delta must equal a same-value control arm's delta (see F-M1 fix).
