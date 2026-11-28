# Stage 06 — Interaction with the enterprise it serves (fence)

**Intent.** The fence condition must be consumed by a live service read, not merely published as a notice, so a failed fence makes the enterprise materially worse.

## End-to-end trace

| Gate | Current source (source-verified) | Result |
|---|---|---|
| Condition-derived service | `engine/infrastructure-service.ts#infrastructureKindFactor` (lines 178-187) returns `derate + (1-derate)*service`; `INFRASTRUCTURE_SERVICE_DERATES.fence = 0.6` (line 154) | Pass |
| Live consumer | `engine/farm-security.ts#theftExposureFactor` (lines 86-95) multiplies `THEFT_UPLIFT_BY_ASSET.fence = 0.35` (line 78) by `(1 - infrastructureKindFactor(state,'fence'))`, capped at 2x | Pass |
| Settlement consumer | `engine/farm-security.ts#theftDeterrenceFactor` (line 425) includes `theftExposureFactor`; realized theft loss uses it (line 487) | Pass |
| Perimeter ids | `failedPerimeterAssetIds` (lines 98-106) lists failed fence/gate ids for status/alerts | Pass |
| Other seams checked | `structureProvidesService` is called only for barn/shed (`tools/registry/housing.ts`, `tools/registry/machinery-logistics.ts`); `failedStorageSpoilageFactor` is called only for linked `grain_bin`/`silo` (`engine/market-system.ts`, `tools/registry/storage.ts`) — neither reads fence condition, which is correct scoping | Pass (N/A) |
| Observation | `get_infrastructure_status` discloses `serviceFactor` and `serviceAvailable` | Pass |
| Ledger / NAV | Theft loss is realized through the security settlement path; NAV write-down is Stage 09 | Pass |

## Evidence matrix

| Claim | Symbol | Evidence | Status |
|---|---|---|---|
| Live fence-condition reader | `farm-security.ts#theftExposureFactor` line 91 | source-verified | Pass |
| Realized loss consequence | `theftDeterrenceFactor` line 425 / line 487 | source-verified | Pass |
| Published derate | `INFRASTRUCTURE_SERVICE_DERATES.fence = 0.6` | source-verified | Pass |
| No false bin/barn interaction | `structureProvidesService` / `failedStorageSpoilageFactor` callers | source-verified | Pass |

**Findings raised in this stage:** none. The prompt's conditional finding ("if no live read consumes the fence condition") does not apply: a live reader exists and changes the persisted theft-loss variable. **Regression:** positive — a failed fence raises `theftExposureFactor` and realized theft loss; negative — repair restores factor 1 and legacy deterrence, with no notice-only effect.
