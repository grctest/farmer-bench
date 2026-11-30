# Stage 4 — Live damage path (rabbit)

Scope: verify hidden damage reaches persisted crop quality, the optional seam is an identity when absent, and noise never publishes hidden truth. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Seam-absent identity | `wildlifeFieldFactor` (`wildlife.ts:465-472`) | source-verified | exactly 1 when seam absent or stand unplanted |
| Seam-present damage | `:473-486` | source-verified | `Σ pressure × damagePerAnimalDay × remaining`, capped 0.18, 3 dp |
| Suppression | `wildlifeDamageRemainingForSpecies` (`:398-417`) | source-verified | best single active efficacy |
| Vulnerability | `wildlifeVulnerableOnDay` (`:447-459`) | source-verified | planted stand + days 0–90 |
| Agronomy feed | `agronomy.ts:1153` → `fieldPestQuality` (`:557-626`) | source-verified | trailing factor validated 0..1 (`:576-582`), applied `:588-589` |
| Observation privacy | `wildlifeObservation` (`wildlife.ts:227-259`) | source-verified | noisy 2-dp values only |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | no tool for the factor itself; scout/install create the seam |
| Registration / availability | three wildlife tools registered once (Stage 1) |
| Handler | inline scout/install handlers (`tools/registry/wildlife.ts:35,118`) |
| Engine mutation | `recordWildlifeObservation` (`:701`), `installWildlifeControl` (`:595`) |
| Scheduler/Night caller | `agronomy.ts:1153` during crop completion / pest-quality settlement |
| Persisted state / invariants | pest quality stored on field yield; factor in [0,1] enforced |
| Observation / alert | stale sighting does not restore damage (hidden pressure stays authoritative) |
| Ledger/NAV settlement | quality affects harvested-lot value via normal sale path |
| Evidence class | source-verified (no runtime probe) |

## Stage-specific trace

Rabbit at day 60 with pressure `p ≥ 0.024` and no control: `damage = p × 0.035 × 1`, capped 0.18. With `repellent` at day 0, remaining ≈ `1 − 0.38 = 0.62`; `controlEfficacy` (`:261-281`) forces 0 after 30 days. The 0–90 window is binding: a scout on day 91 produces damage neither from the curve (still 0.636 at day 100) nor from the window.

## Findings

No engine defect at this stage. Cross-stage: WLD-rabbit-01 (cap), WLD-rabbit-02 (formula). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: scouted planted wheat field at day 60, pressure 0.60 → factor `1 − min(0.18,0.021) = 0.979`, reduced persisted quality.
- Negative: unscouted / fallow field or day 91 → factor 1.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. Open finding(s) carried here: `WLD-rabbit-01`, `WLD-rabbit-02`. No runtime provider or full suite was run.
