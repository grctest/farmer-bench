# Stage 2 — Seeded seasonal pressure (rabbit)

Scope: verify the seeded `wildlife`-stream curve for `rabbit` and its season/reproducibility. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Dedicated stream | `uniform(seed,'wildlife',day,phase,index)` (`wildlife.ts:216`) | source-verified | field-addressed phase `:203-208`, fixed-seed reproducible |
| Seasonal curve | `:217-221` | source-verified | `round(raw × max(0,1−|day−60|/110) × 100)/100`, no 0.25 baseline (WLD-rabbit-02, High) |
| Host gating | `:202,212-215` | source-verified | non-host crop → 0 |
| Vulnerability window | `wildlifeVulnerableOnDay` (`:447-459`) | source-verified | planted stand + days 0–90 |
| Design-doc parity | `lat.md/precision-agronomy.md:69-71` | source-verified | same triangular band, no baseline |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `scout_wildlife` publishes only noisy `wildlifeObservation` values (`tools/registry/wildlife.ts:59-64,97`) |
| Registration / availability | M/A/E phases; valid field and scouting cash |
| Handler | `tools/registry/wildlife.ts:35-98` |
| Engine mutation | none from the pure draw; `recordWildlifeObservation` stores the noisy result |
| Scheduler/Night caller | none; hidden draw re-evaluated in `wildlifeFieldFactor` (`:473`) |
| Persisted state / invariants | no pressure value stored; deterministic function of seed/day/year/field/index |
| Observation / alert | `wildlifeObservation` (`:227-259`), all-zero shortcut (`:234-239`) |
| Ledger/NAV settlement | scouting fee only (`tools/registry/wildlife.ts:48-58,74-86`) |
| Evidence class | source-verified (no runtime probe) |

## Stage-specific arithmetic

At day 60 the band is 1.0, so pressure equals the seeded draw rounded to 2 dp. At day 170 the triangular band reaches zero, but `wildlifeVulnerableOnDay` stops damage at day 91 anyway. The prompt's 0.25 baseline would fabricate year-round rabbits, contradicting both source comment `:218-219` and `lat.md/precision-agronomy.md:71`.

## Findings

WLD-rabbit-02 (High). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: fixed-seed day-60 host field yields the seeded draw rounded to 2 dp.
- Negative: day 91+ (damage) or non-host field yields 0.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. Open finding(s) carried here: `WLD-rabbit-02`. No runtime provider or full suite was run.
