# Stage 10: Failure modes and recovery

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe).

Persona: seed `gate-audit-140`, ruleset `standard`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | rejection codes registered in `DOMAIN_REJECTION_CODES` / tool descriptions |
| Reachable | PASS | each mode has a live handler path |
| Executed | PASS | guards fail closed and return specific codes |
| Effective | PARTIAL-by-design | loss of housing/storage/power are other-asset seams; gate's live losses are theft uplift and pasture block |
| Observable and recoverable | PASS | enabling tools and once-per-year notices on every refusal |
| Settled and durable | PASS | rejected repairs mint no cash/condition; ledger once-keys prevent double posting |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

| Failure mode | Refusal / state | Recovery | Authority |
|---|---|---|---|
| Overdue inspection | `INFRASTRUCTURE_INSPECTION_DUE` notice once/year; `daysUntilDue = 0`, `enablingTool: inspect_infrastructure_asset` | `inspect_infrastructure_asset` | `infrastructure-assets.ts#advanceInfrastructureNight`, `infrastructure-service.ts#infrastructureOverdueDays` |
| Failed asset (gate) | `failed: true`, `failedYearIndex`/`failedDay`, `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_GATE` notices, `serviceFactor: 0.7`, NAV write-down | `repair_infrastructure_asset` (cash) or completed bound `construct_infrastructure` + second call (GT-01) | `infrastructure-assets.ts#repairInfrastructureAsset`, `#applyInfrastructureConstruction` |
| Blocked pasture | `PASTURE_ASSET_FAILED` from `validatePastureAssignment`; no ids in payload (GT-04) | repair clears `failed`; block derives from persisted state | `engine/housing.ts#validatePastureAssignment` |
| Lost housing / storage / power | `barnCapacityLossHead`/`structureProvidesService`/`failedStorageSpoilageFactor`/`generatorUsable` are other-asset seams; not charged to a gate | n/a for gate | `infrastructure-assets.ts`, `power-system.ts` |
| Raised spoilage | storage-only; a failed gate contributes no spoilage | n/a for gate | `failedStorageSpoilageFactor` |
| Storm damage at cap | max 40% storm / 15% (+10 runoff) flood; per-event stamp | repair or `protect_flood_assets` before the night | `applyStructureWeatherDamage`, `applyFloodAssetExposure` |
| Lien-blocked sale | pledged collateral refused with `SALE_REQUIRES_LIEN_RELEASE`; gate has no sale tool, so this is a cross-asset guardrail, not a gate path | `pay_off_lien` / `release_lien` | `land-water.md#Parcels and ownership`, `structures.ts#structureInUse` |

- **Non-destructive rejection.** Register failures return the original `state`; `repair_infrastructure_asset` returns `PRECONDITION_FAILED`/`INSUFFICIENT_CASH` before any mutation; `NO_REPAIR_NEEDED` at condition 100 prevents a second charge. A rejected repair never mints condition or cash — source-verified.
- **Notice suppression and reset.** `lastDueNoticeYearIndex` / `lastFailureNoticeYearIndex` suppress repeats; `withoutNoticeStamps` clears both on repair so a later failure in the same year notifies again — source-verified.
- **Once-keyed postings.** `src/farmbench/engine/ledger.ts#hasLedgerOnceKey` / `#postOnceKeyedLedgerEntry` guard theft and other settlement retries; the flood/storm helpers stamp per event id — source-verified.

## Entity-specific checks

- Every listed mode has a specific code and a non-destructive actionable path — source-verified.
- A rejected repair grants no free condition or cash — source-verified.
- No fixed-seed run was executed, so runtime sequencing of these paths on seed `gate-audit-140` is not claimed.

## Findings

- No stage-specific finding (stage-4 and stage-5 findings are recorded in the companion file). Back to the [pack index](README.md).
