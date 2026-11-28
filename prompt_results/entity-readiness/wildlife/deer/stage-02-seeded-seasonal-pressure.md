# Stage 2: Seeded seasonal pressure

## Auditor stance

Seed `farmbench-audit-049-deer` (analysis only), ruleset `standard`, planted host field, 365-day horizon. **Stage verdict: Functional; spec stale (WLD-deer-02, High).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `wildlife` RNG stream | `wildlife.ts:203-208` via `rngPhaseCoordinate(...,'wildlife',...)` | source-verified | field-addressed phase; reproducible for a fixed seed |
| Seasonal curve | `wildlife.ts:216-221` | source-verified | `round(uniform × max(0,1−|day−210|/150) × 100)/100`, NOT prompt's `0.25+0.75×…` |
| Host-crop gating | `wildlife.ts:202,212-215` | source-verified | non-host crop → exactly 0 |
| Vulnerability window | `wildlifeVulnerableOnDay` (`wildlife.ts:412-424`) | source-verified | planted stand required; days 0-365 for deer |
| Doc parity | `lat.md/precision-agronomy.md:69-71` | source-verified | documents triangular band, no baseline |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Read helpers `wildlifePressure`/`wildlifeVulnerableOnDay` are pure; only the three `wildlifeToolEntries` are provider-visible (Stage 1). |
| Reachable | `scout_wildlife` returns `wildlifeObservation(...)` which calls `wildlifePressure` internally (`wildlife.ts:233`); no hidden state needed beyond seed and field. |
| Executed | Dispatcher validation (`tool-validation.ts:39`) → scout handler (`tools/registry/wildlife.ts:34-98`); pressure is drawn and stored as a noisy record. |
| Effective | Hidden draw drives `wildlifeFieldFactor` (`wildlife.ts:438`) once the seam exists; the noisy observation drives alerts/status, never hidden truth (`wildlife.ts:250-257`). |
| Observable/recoverable | Perception is bounded: observation clamps noise to 0.5-2 (`:246-248`) and values to 0-1 (`:250-257`); all-zero truth stays exactly zero (`:234-239`). |
| Settled/durable | Pressure is a function of `(seed, yearIndex, day, field.id, species index)`; no persisted pressure field to duplicate. |
| Repeatable/economical | Fixed seed replay is deterministic by construction; no 365-day execution was performed. |

## Stage-specific arithmetic

At `day = 210` the band is 1.0, so pressure equals the seeded `uniform` draw rounded to 2 dp. At `day = 60` the band is `1 − 150/150 = 0`; at `day = 360` it is `1 − 150/150 = 0`; the vulnerable window (0-365) is wider than the spread, so out-of-band days are zero from the curve itself. Adding the prompt's 0.25 baseline would make deer present year-round, contradicting `lat.md/precision-agronomy.md:71` ("no out-of-season baseline").

## Stage findings and fixes

WLD-deer-02 (High): correct the prompt/docs, not the engine. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: fixed-seed day-210 host-field pressure equals the seeded draw rounded to 2 dp.
- Negative: day-360 or non-host field pressure is exactly 0 and the scout publishes all zeros.
- Probe status: **not run**.
