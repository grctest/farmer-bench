# Stage 3 — Economic threshold floor (vole)

Scope: verify that one authoritative pressure floor is used by both the damage path and the agent-facing decision, and that enforcement is live. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Base threshold formula | `economicThresholdPressure` (`pests.ts:642-679`) | source-verified | `cost/(cropValue×maxLoss×efficacy)`, clamped 0–1 |
| Shared exposure authority | `wildlifeExposureDaysForSpecies` (`wildlife.ts:299-306`) | source-verified | `max(1, min(120, vulnerableTo−vulnerableFrom))` → vole = 120 |
| Shared species floor | `economicThresholdForSpecies` (`:310-327`) | source-verified | cheapest targeting control when none supplied |
| Damage-path floor | `:480` | source-verified | calls the same helper as the decision path |
| Decision-path floor | `wildlifeTreatmentDecision` (`:364-369`) | source-verified | same helper, per selected control |
| Tool publication | `tools/registry/wildlife.ts:180-199,203-230` | source-verified | threshold/treat/totals echoed |
| Enforcement | `:125-131` + `wildlife.ts:633-635` | source-verified | on by default; `advisoryOnly` opts out |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `get_wildlife_status` (read-only) and `install_wildlife_control` with `advisoryOnly` boolean schema extra |
| Registration / availability | `tools/registry/wildlife.ts:102-147,148-236` |
| Handler | status at `:158`; install at `:118` |
| Engine mutation | install posts cost when `decision.treat` or advisory override |
| Scheduler/Night caller | none |
| Persisted state / invariants | threshold derived per call, never cached or caller-supplied |
| Observation / alert | status requires a fresh sighting before publishing recommendations (`:180-202`) |
| Ledger/NAV settlement | no ledger write when `BELOW_ECONOMIC_THRESHOLD` (guard at `wildlife.ts:633` precedes ledger at `:645`) |
| Evidence class | source-verified (no runtime probe) |

## Stage-specific arithmetic

`maxYieldLossPct = min(1, 0.05 × 120) = 1`; cheapest vole control is `rodent_control` (1,400c, 0.62); floor = `1400/(100000×1×0.62) = 0.0226 → 0.023` on **both** paths. The prior "0.045 damage floor vs 0.023 published floor" divergence no longer reproduces (WLD-vole-03 resolved).

## Findings

None open. Resolved: WLD-vole-03, WLD-vole-05, WLD-vole-09. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: enforced install at pressure 0.03 returns `BELOW_ECONOMIC_THRESHOLD` with cash unchanged.
- Negative: pressure 0.06 with default enforcement posts 1,400c/acre × acres once and reports `economicPayback: true`.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
