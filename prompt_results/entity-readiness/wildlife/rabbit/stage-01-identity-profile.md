# Stage 1 — Identity and profile (rabbit)

Scope: verify the single `rabbit` entity's published profile and the one-time exposure of the three wildlife tools. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `rabbit` identity | `WILDLIFE_PROFILES.rabbit` (`wildlife.ts:68-77`) | source-verified | peak 60, spread 110, window 0–90, 0.035/animal-day — numeric match |
| Display name | `:69` | source-verified | `'Rabbits'`, not prompt `'Rabbit'` (WLD-rabbit-10, Low) |
| Damage cap | `MAX_WILDLIFE_DAMAGE_SHARE` (`:147`) | source-verified | 0.18, not prompt 0.4 (WLD-rabbit-01, Medium) |
| Crop value | `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` (`:150`) | source-verified | 100,000c/acre — match |
| Observation caps | 12 / 30 d / 4 (`:132,135,141`) | source-verified | module constants + state age filter (WLD-rabbit-06, Low) |
| Rabbit control | `WILDLIFE_CONTROLS.repellent` (`:108-116`) | source-verified | 900c/ac, eff 0.38, 30 d, habituation 0.009; also targets deer/goose |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `scout_wildlife` (91.1), `install_wildlife_control` (91.2, hand-written schema), `get_wildlife_status` (91.3, `phase:'*'`) — `tools/registry/wildlife.ts:25-237` |
| Registration / availability | `wildlifeToolEntries`; dedupe assertion `registry.ts:636-645`; provider visibility `registry.ts:741` |
| Handler | inline handlers at `tools/registry/wildlife.ts:35,118,158` |
| Engine mutation | `recordWildlifeObservation` (`:701-746`), `installWildlifeControl` (`:595-695`) |
| Scheduler/Night caller | none; damage recomputed from persisted seam at `agronomy.ts:1153` |
| Persisted state / invariants | `field.wildlife` on `FieldState`; cash from `accountBalanceCents` |
| Observation / alert | `wildlifeAlerts` (`:748-797`), status tool (`:158-234`) |
| Ledger/NAV settlement | `crop_protection` debit / `cash` credit at `:645-657` and `tools/registry/wildlife.ts:74-86` |
| Evidence class | source-verified (no runtime probe) |

## Findings

WLD-rabbit-01 (Medium), WLD-rabbit-06 (Low), WLD-rabbit-10 (Low). The 0–90 vulnerability window is narrower than the 110-day spread, so the window — not the curve — is the binding late-season limit. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: planted soybean field at day 60 yields seeded rabbit pressure inside the 0–90 window.
- Negative: day 91 or non-host field → factor 1 and all-zero observation.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. Open finding(s) carried here: `WLD-rabbit-01`, `WLD-rabbit-06`, `WLD-rabbit-10`. No runtime provider or full suite was run.
