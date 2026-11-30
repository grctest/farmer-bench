# Verification — field history and rotation memory

Scope: source-only. `bun test`, the full check chain and live model providers were **not** run. No public-dispatcher probe was authorized, so every runtime path is **not re-probed**.

| Check | Method | Result |
| --- | --- | --- |
| `withFieldHistory` appends and bounds to 4 | Direct read `field-history.ts:17-29` (`.slice(-4)`) | Pass — source-verified |
| Field-level live write at harvest | `crop-completion-harvest.ts:157,181`; `crop-completion.ts:1330`; `crop-operations.ts:1117` | Pass — source-verified |
| `rotationAcceptance` factors | `field-history.ts:107-158`: 0.12 interval gap, 0.04/yr consecutive capped 0.15, floor 0.7 | Pass — source-verified |
| `rotationDiversityIndex` 0..1 | `field-history.ts:161-171` | Pass — source-verified |
| Soybean legume N credit | `crop-zones.ts#legumeNCreditForCrop:1132`; live use in `crop-completion.ts` | Pass — source-verified |
| `refinedRotationQualityFactor` live in stand quality | `agronomy.ts:1503-1506` | Pass — source-verified |
| `zonedRotationPenaltyFactor` live | `agronomy.ts:1507-1511`; reads `field.zoneHistories` | Pass (call) / **F-04** (stale data) |
| Per-zone mirror at creation | `field-zones.ts:504-512` → `withFieldZoneHistories` | Pass — source-verified |
| Per-zone mirror at harvest | `crop-zone-commit.ts:375-388` discards `zoneHistoryContributions` | **F-04** — source-verified |
| Field-history invariant | `assertHistoryAndGradedLots` (`invariants-extra.ts:1910-1938`) called at `invariants.ts:132` | Pass — source-verified |
| Per-zone invariant | No check of `zoneHistories` / `priorCropHistory` | **F-06** — source-verified |
| Dead helper callers (dated) | All now have production callers | Now-fixed — source-verified |
| Lease chain live | `lending-night.ts:128-129`, `financial-lifecycle.ts:343`, `land-auctions.ts:582` | Now-fixed — source-verified |
| Zoned NAV | `scoring.ts:1103` → `zone-nav.ts#zoneCropValues` | Now-fixed — source-verified |
| Fixed-seed 365-day run reaches terminal state | Not re-probed (no authorization) | **Not verifiable** this session |
| Economic viability of rotation on one field | Not re-probed | **Not established** |

Evidence disposition: **source-verified** for all source-derivable claims; **committed-artifact** for catalog JSON / README / CHANGELOG values; **historical** for prior dated audit folders; **runtime-probed = none**.

## Renewal verification

Renewal date 2026-11-30. Verified by direct `grep`/read of current `src/farmbench/**` for the exact symbols cited in the prompt "Current implementation notes (post-remediation)" and in the stage renewal paragraphs; the `lat.md/` implementation map was used only for orientation. No live model provider, dispatcher probe, `bun test`, check chain or full test suite was run, so nothing here is runtime-probed. Prior artifacts remain labelled committed-artifact/historical.

Exact source reads used (direct `src/farmbench/**` reads, this renewal): `catalog/data/parcels.json`, `tools/registry/land-auctions.ts#get_land_auctions`, `field-history.ts#zonedRotationPenaltyFactor`, `crop-zones.ts#harvestZone (zoneHistoryContributions not consumed)`, `tools/registry/leases.ts#buy_land / #sell_land`, `parcel-transfers.ts#revaluedLandQuoteCents / #parcelMinimumDownPaymentCents`, `soil.ts#slopePctForField / #coverFractionForField / #runoffForField / #nitrateLeachingKgHa`, `water-rights.ts#withFieldSetbacks`, `crop-zones.ts#zoneStandPlanterParity / #harvestZone`, `realism/zone-nav.ts#zoneCropValues`, `water-rights.ts#parcelSupportsIrrigation / #fieldSetbackDistancesFromFeatures`, `tools/registry/observability.ts#get_field_status (soilClass/parcelFeatures)`, `observe-views.ts#zoneBriefingAlerts`, `scoring.ts#computeNav`.
