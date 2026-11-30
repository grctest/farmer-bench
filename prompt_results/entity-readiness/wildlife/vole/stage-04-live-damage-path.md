# Stage 4 — Live damage path (vole)

Scope: verify that hidden seeded damage reaches persisted field yield/lot quality, that the optional seam is a true identity when absent, and that observation noise never publishes hidden truth. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Seam-absent identity | `wildlifeFieldFactor` (`wildlife.ts:465-472`) | source-verified | exactly 1 when seam absent or stand unplanted |
| Seam-present damage | `:473-486` | source-verified | `Σ pressure × damagePerAnimalDay × remaining`, capped 0.18, 3 dp |
| Suppression | `wildlifeDamageRemainingForSpecies` (`:398-417`) | source-verified | best single active efficacy; never stacks below it |
| Vulnerability | `wildlifeVulnerableOnDay` (`:447-459`) | source-verified | planted stand + run-day window |
| Agronomy feed | `agronomy.ts:1153` → `fieldPestQuality` (`:557-626`) | source-verified | trailing factor validated 0..1 (`:576-582`) and applied at `:588-589` |
| Observation privacy | `wildlifeObservation` (`wildlife.ts:227-259`) | source-verified | noisy 2-dp values; hidden draw never returned |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | no tool for the factor itself; `scout_wildlife`/`install_wildlife_control` create the seam |
| Registration / availability | three wildlife tools registered once (Stage 1) |
| Handler | inline scout/install handlers (`tools/registry/wildlife.ts:35,118`) |
| Engine mutation | `recordWildlifeObservation` (`:701`) and `installWildlifeControl` (`:595`) write `field.wildlife` |
| Scheduler/Night caller | `agronomy.ts:1153` during crop completion/pest-quality settlement |
| Persisted state / invariants | pest quality stored on field yield; factor in [0,1] enforced by `fieldPestQuality` |
| Observation / alert | stale sighting does not restore damage (`:461-464` doc, gated by hidden pressure) |
| Ledger/NAV settlement | quality affects harvested-lot value through the normal sale path |
| Evidence class | source-verified (no runtime probe) |

## Stage-specific trace

Vole at day 30 with pressure `p ≥ 0.023` and no control: `damage = p × 0.05`, capped at 0.18. With `rodent_control` at day 0, remaining ≈ `1 − 0.62 = 0.38`, so damage ≈ `p × 0.05 × 0.38`. `controlEfficacy` (`:262-281`) decay to 0 past 60 days removes suppression. Unscouted and fallow fields return exactly 1, so baseline runs are bit-identical.

## Findings

No engine defect at this stage. Cross-stage: WLD-vole-01 (cap), WLD-vole-02 (pressure formula). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: scouted planted corn field at day 30 with pressure 0.60 → factor 0.97 (damage 0.03, under cap) and reduced persisted quality.
- Negative: unscouted or fallow field → factor 1.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. Open finding(s) carried here: `WLD-vole-01`, `WLD-vole-02`. No runtime provider or full suite was run.
