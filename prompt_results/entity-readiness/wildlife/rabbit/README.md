# Rabbit pressure — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Medium — Medium — Medium — OPEN — prompt damage cap is stale.

- **Technical support:** source-verified present; all seven gates pass at source level.
- **Economic result:** not established. Source arithmetic is possible; no fixed-seed dispatcher run was authorized or performed.
- **Evidence classes:** `source-verified` (direct reads at HEAD `b170effb`, 2026-11-28); `runtime-probed` (none); `committed-artifact` (prior fix commits, dated only); `historical` (prior folders, not used for status).

## Persona / opening scenario (recorded, not executed)

Fixed analysis seed `farmbench-audit-049-rabbit`; ruleset `standard`; opening scenario = planted host field (`alfalfa`/`soybean`/`wheat`) with cash and no wildlife seam; horizon 365 days across M/A/E/N phases. No runtime probe: dispatcher success is **not** claimed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and profile | `stage-01-identity-profile.md` | Functional with stale cap/name spec |
| 2 Seeded seasonal pressure | `stage-02-seeded-seasonal-pressure.md` | Functional; prompt formula stale |
| 3 Economic threshold floor | `stage-03-economic-threshold-floor.md` | Functional; single shared authority now |
| 4 Live damage path | `stage-04-live-damage-path.md` | Functional |
| 5 Control installation | `stage-05-control-installation.md` | Functional; payback enforced by default |
| 6 Observation and alerts | `stage-06-observation-alerts.md` | Functional |
| 7 Failure modes and recovery | `stage-07-failure-recovery.md` | Functional |
| 8 Profit, invariants, repeatability | `stage-08-profit-invariants-repeatability.md` | Not economically verified |

## Open findings (top first)

1. `WLD-rabbit-02` **High** — prompt publishes `0.25 + 0.75×max(0,1−|day−60|/110)`; source and `lat.md` use `round(uniform × max(0,1−|day−peak|/spread) × 100)/100` with no baseline.
2. `WLD-rabbit-01` **Medium** — prompt says `MAX_WILDLIFE_DAMAGE_SHARE = 0.4`; source and design doc publish `0.18`.
3. `WLD-rabbit-06` **Low** — prompt says observation caps are "state-derived"; caps (12 / 30 d / 4) are module constants with state age filtering.
4. `WLD-rabbit-10` **Low** — profile display name is `Rabbits` (plural), not the prompt's `Rabbit`.

## Now fixed since the prior audit (no longer reproduce)

- `WLD-rabbit-09` — **resolved**: `install_wildlife_control` declares a schema via `schemaWithExtraArgs` admitting `advisoryOnly`; `input-schema-fallbacks.ts` types both `advisoryOnly` and `enforcePayback` as booleans; `validateToolArgs` uses the declared schema.
- `WLD-rabbit-05` — **resolved**: public handler passes `requireEconomicPayback: input['advisoryOnly'] !== true`; enforcement on by default.
- `WLD-rabbit-03` — **resolved**: damage and decision paths share `economicThresholdForSpecies` / `wildlifeExposureDaysForSpecies`; rabbit floor ≈ `900/(100000×1×0.38) = 0.024` on both.
- `WLD-rabbit-04` — **resolved**: decision/install/status results include acre-scaled `preventableLossCents` and `netBenefitCents`.
- `WLD-rabbit-08` — **resolved**: `recordWildlifeObservation` skips seam creation for all-zero observations.

See `findings-and-fixes.md` and `verification.md`.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Medium — Medium — Medium — OPEN — prompt damage cap is stale.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `WLD-rabbit-01` — Medium — Medium — Medium — OPEN — prompt damage cap is stale
- `WLD-rabbit-02` — High — High — High — OPEN — seasonal-pressure formula is stale in the prompt
- `WLD-rabbit-06` — Low — Low — Low — observation caps are module constants, not state-derived
- `WLD-rabbit-10` — Low — Low — Low — profile display name is plural

Resolved since the prior audit:

- WLD-*-09 / WLD-*-05 (schema / payback enforcement) — **Re-verified fixed:** `install_wildlife_control` declares `advisoryOnly` (`tools/registry/wildlife.ts:111-117`) and passes `requireEconomicPayback: input["advisoryOnly"] !== true` (`:130`), so payback is enforced by default
- WLD-*-03 / WLD-*-04 (threshold / acre scaling) — **Re-verified fixed:** `economicThresholdForSpecies` (`wildlife.ts:310`) is the single authority; `wildlifeTreatmentDecision` (`:333`) reports acre-scaled `preventableLossCents`/`netBenefitCents`
- WLD-*-08 (all-zero scout) — **Re-verified fixed:** `recordWildlifeObservation` (`wildlife.ts:701`) returns unchanged state for an unseamed field with all-zero values

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
