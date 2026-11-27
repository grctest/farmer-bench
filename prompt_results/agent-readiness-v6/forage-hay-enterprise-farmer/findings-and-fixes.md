# Findings and fixes — Forage and hay enterprise farmer

Severity-ranked current-source findings. All paths/symbols were resolved in the current tree at audit time. Fixes and regression scenarios are **proposed only**; none was executed. Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days.

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) | Concurrent plan |
|---|---|---|---|---|---|---|---|---|
| F23-01 | High | 6 Sale | `sell_forage` derives `cropId` from caller `cropId`/`crop` (default `alfalfa`) and passes it to `resolveCertificationSale`, which filters active certifications by `certificationCoversCrop`. The inventory lot already carries persisted provenance at `storageQuality.cropId`, but the handler ignores it, so a seller can claim a crop with a richer active certification premium on a lot of another crop. | src/farmbench/tools/registry/markets.ts#marketsToolEntries (sell_forage, caller `cropId`); src/farmbench/engine/certifications.ts#resolveCertificationSale; src/farmbench/engine/forage.ts (bale writes `storageQuality.cropId`) | Derive `cropId` from `lot.storageQuality.cropId` (or the forage `ForageLotRecord`) and ignore/reject caller crop identity; report ignored args. | Sell an alfalfa lot with an alfalfa certification and assert the published premium applies. | Sell the same lot declaring a different crop and assert either rejection or the alfalfa premium from provenance. | None mapped |

## Historical / remediated leads (not current findings)

- Prior finding V23-01 is remediated: `manage_forage status` publishes eligible crops and storage bands, so eligibility is no longer discoverable only through `UNKNOWN_PRODUCT`.
- `FORAGE_TEST_TURNAROUND_DAYS` is consumed by `forage.ts` and `letters.ts`, so delayed lab results are not letter-routing only.
