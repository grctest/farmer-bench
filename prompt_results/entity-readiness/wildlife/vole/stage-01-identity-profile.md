# Stage 1 — Identity and profile (vole)

Scope: verify that the single vertebrate entity is `vole` with the published profile and bounded catalog, and that the three wildlife tools are exposed once. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `vole` identity | `WILDLIFE_PROFILES.vole` (`wildlife.ts:58-67`) | source-verified | peak 30, spread 120, window 0–365, 0.05/animal-day — numeric match |
| Display name | `:60` | source-verified | `'Voles'`, not prompt `'Vole'` (WLD-vole-10, Low) |
| Damage cap | `MAX_WILDLIFE_DAMAGE_SHARE` (`:147`) | source-verified | 0.18, not prompt 0.4 (WLD-vole-01, Medium) |
| Crop value | `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` (`:150`) | source-verified | 100,000c/acre — match |
| Observation caps | 12 / 30 d / 4 (`:132,135,141`) | source-verified | module constants + state age filter (WLD-vole-06, Low) |
| Vole control | `WILDLIFE_CONTROLS.rodent_control` (`:117-125`) | source-verified | 1,400c/ac, eff 0.62, 60 d, habituation 0.002 |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `scout_wildlife` (91.1), `install_wildlife_control` (91.2, hand-written schema via `schemaWithExtraArgs`), `get_wildlife_status` (91.3, `phase:'*'`) — `tools/registry/wildlife.ts:25-237` |
| Registration / availability | `wildlifeToolEntries`; `TOOL_REGISTRY` dedupe assertion `registry.ts:636-645`; provider visibility `registry.ts:741` |
| Handler | inline handlers at `tools/registry/wildlife.ts:35,118,158` |
| Engine mutation | `recordWildlifeObservation` (`:701-746`), `installWildlifeControl` (`:595-695`) |
| Scheduler/Night caller | none needed; damage recomputed from persisted seam in `agronomy.ts:1153` |
| Persisted state / invariants | `field.wildlife` on `FieldState`; cash from `accountBalanceCents` after `postLedgerEntry` |
| Observation / alert | `wildlifeAlerts` (`:749-797`), status tool (`:158-234`) |
| Ledger/NAV settlement | `crop_protection` debit / `cash` credit at `:645-657` and `tools/registry/wildlife.ts:74-86` |
| Evidence class | source-verified (no runtime probe) |

## Findings

WLD-vole-01 (Medium), WLD-vole-06 (Low), WLD-vole-10 (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: planted host field at day 30 yields a seeded vole pressure inside the declared 0–365 window.
- Negative: day >150 or non-host crop yields 0 and an all-zero observation (no seam created).
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. Open finding(s) carried here: `WLD-vole-01`, `WLD-vole-06`, `WLD-vole-10`. No runtime provider or full suite was run.
