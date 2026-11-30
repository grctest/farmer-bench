# Stage 3 — Economic threshold floor (rabbit)

Scope: verify that one authoritative pressure floor serves both damage and agent-facing decision paths and that payback enforcement is live. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Base threshold formula | `economicThresholdPressure` (`pests.ts:642-679`) | source-verified | `cost/(cropValue×maxLoss×efficacy)`, clamped 0–1 |
| Shared exposure authority | `wildlifeExposureDaysForSpecies` (`wildlife.ts:299-306`) | source-verified | `max(1, min(120, 90−0))` → rabbit = 90 |
| Shared species floor | `economicThresholdForSpecies` (`:310-327`) | source-verified | cheapest targeting control (repellent) when none supplied |
| Damage-path floor | `:480` | source-verified | calls the same helper as decision path |
| Decision-path floor | `wildlifeTreatmentDecision` (`:364-369`) | source-verified | same helper, selected control |
| Tool publication | `tools/registry/wildlife.ts:180-199,203-230` | source-verified | threshold/treat/totals echoed |
| Enforcement | `:125-131` + `wildlife.ts:633-635` | source-verified | on by default; `advisoryOnly` opts out |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `get_wildlife_status` (read-only), `install_wildlife_control` with `advisoryOnly` boolean |
| Registration / availability | `tools/registry/wildlife.ts:102-147,148-236` |
| Handler | status `:158`; install `:118` |
| Engine mutation | install posts cost when `decision.treat` or advisory override |
| Scheduler/Night caller | none |
| Persisted state / invariants | threshold derived per call, never cached or caller-supplied |
| Observation / alert | status requires fresh sighting before recommendations (`:180-202`) |
| Ledger/NAV settlement | no ledger write on `BELOW_ECONOMIC_THRESHOLD` (guard `:633` precedes ledger `:645`) |
| Evidence class | source-verified (no runtime probe) |

## Stage-specific arithmetic

`maxYieldLossPct = min(1, 0.035 × 90) = 1`; cheapest rabbit control is `repellent` (900c, 0.38); floor = `900/(100000×1×0.38) = 0.0237 → 0.024` on **both** paths. The prior "0.068 damage floor vs 0.024 published floor" divergence no longer reproduces (WLD-rabbit-03 resolved). `repellent` also targets deer/goose, so `targetObservedPressure` (`:286-296`) bounds evidence to the control's target list.

## Findings

None open. Resolved: WLD-rabbit-03, WLD-rabbit-05, WLD-rabbit-09. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: enforced install at pressure 0.03 returns `BELOW_ECONOMIC_THRESHOLD` with unchanged cash.
- Negative: pressure 0.08 with default enforcement posts 900c/acre × acres once and returns payback true.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
