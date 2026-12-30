# 4 — Deterrence

**Stage verdict: Partially functional.**

`theftDeterrenceFactor` is the single live deterrence authority: it is computed from installed controls, serviced powered cameras, patrol recency and perimeter exposure, published in the status view, and consumed by the Night theft settlement. It is not a notice. But distinct controls stack across sites all the way to the published 0.05 floor with no lower stacking limit (`F-S5`), and the theft path never passes a site, so spatial control/patrol placement is not distinguished (`F-S8`).

## Evidence matrix

| Gate | Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| One deterrence authority | `get_security_status` | `securityStatusView` | none (read) | `theftNight` | `theftDeterrenceFactor` + `theftDeterrenceFactors` breakdown | none directly | `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` | source-verified |
| Factor arithmetic | same | `theftDeterrenceBreakdown` | none | same | `cameraShare`, `controlShare`, `patrolShare`, `exposureShare`, `rawFactor`, `factor`, `floorApplied` | none | `src/farmbench/engine/farm-security.ts#theftDeterrenceBreakdown` | source-verified |
| Camera share | same | `installedSecurityCameras` | — | same | `securityCameras` | camera capital/maintenance separate | `src/farmbench/engine/automation-assets.ts#installedSecurityCameras` | source-verified |
| Perimeter exposure | same | `theftExposureFactor` | — | same | `perimeter.theftExposureFactor` (infrastructure status) | none (raises loss) | `src/farmbench/engine/farm-security.ts#theftExposureFactor` | source-verified |
| Live consumption | — | `theftNight` multiplies `lossBySeverity` by `theftDeterrenceFactor(next)` | — | `createFinanceSystem` → `theftNight` | `NOTICE-THEFT-…` message states base × deterrence | `losses` debit / `cash` credit | `src/farmbench/engine/finance/transfers-night.ts#theftNight` | source-verified |
| Status disclosure | `get_security_status` | `securityStatusView` | — | — | `powered`, `patrolDaysRemaining`, `openAlarms`, `failedPerimeterAssetIds`, breakdown | — | `farm-security.ts#securityStatusView` | source-verified |

## Arithmetic (source-verified)

Composition, all multiplicative and clamped once at the end:

```
cameraShare   = installedSecurityCameras(state) > 0 ? 0.25 : 1
controlShare  = Π (1 − coverage × conditionPct/100)      (live, unpowered skipped, expired skipped)
patrolShare   = 0.9 if a patrol stamp is ≤ 7 days old else 1
exposureShare = min(2, Π (1 + uplift × (1 − infrastructureKindFactor))) ; fence +0.35, gate +0.2
raw           = round(cameraShare × controlShare × patrolShare × exposureShare, 3)
factor        = clamp(raw, 0.05, 1)
```

- Controls at one site, no camera or patrol: `0.8 × 0.72 × 0.88 × 0.78 = 0.3956` → loss 2,500c × 0.396 ≈ 989c.
- Add a powered camera (`0.25`) and a fresh patrol (`0.9`): `0.089` → loss 2,500c × 0.089 ≈ 223c.
- Repeated stacking is allowed because the duplicate guard is only per `(siteId, controlId)`: 12 × `alarm` (0.28 coverage) across 12 sites gives `0.72^12 ≈ 0.0194`, which clamps to the `0.05` floor. `MAX_SECURITY_CONTROLS = 12` bounds the count but does not preserve a published stacking cap ≥ 0.05.
- `conditionPct` is written once at `100` and no code path degrades it, so the condition multiplier is permanently `1` today.

## Gate results

- **Effective — yes (source).** The nightly theft settlement uses this exact factor (`transfers-night.ts#theftNight`), and the loss reaches `losses`/`cash` and `accounts_payable`.
- **Observable — yes.** The breakdown and exposure factor are published by `get_security_status` and by the infrastructure perimeter read; they reconcile to the settled number and to the `NOTICE-THEFT` message.
- **Repeatable / capped — no.** The only cap is the 0.05 floor reached through uncapped cross-site multiplication (`F-S5`); controls that outlive `persistenceDays` remain recorded and block repurchase (`F-S4`).
- **Economical — no.** See `F-S2`: the deterrence change is real but cannot repay any control cost within a 365-day horizon.

## Findings

- **F-S5 (High)** — distinct controls stack multiplicatively across sites down to the 0.05 floor with no published stacking stops.
- **F-S2 (High)** — the realised saving is an order of magnitude below the cheapest control price.
- **F-S8 (Medium)** — `theftNight` calls `theftDeterrenceFactor(next)` with no `siteId`, so the per-site patrol stamp the breakdown supports is never used in settlement, and controls at site A deter theft attributed to no site.

## Regression scenarios

- **Positive:** install `lighting` at `yard`; `get_security_status` reports `theftDeterrenceFactor` of `0.800`, and holding the same theft event constant, the settled loss is `round(2500 × 0.8)` vs `2500` unsecured.
- **Negative:** a hack must not be able to buy 12 `alarm` controls at 12 sites and drive the realised factor to `0.05`; the published stacking cap must stop the factor at the intended value and no `floorApplied: true` should be reachable by ordinary retail purchases.
