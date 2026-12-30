# 6. Interaction with the enterprise it serves

## Scope

Search for a live consumer of this gate's condition: `structureProvidesService`
is called only for barn/shed and `failedStorageSpoilageFactor` only for a
linked bin, silo or flower cooler. If no live read consumes the `gate`
condition, record that as the finding rather than assuming the interaction
exists; if one does, require it to change persisted service state and not only
publish a notice.

## Verdict

**Partially functional.** There *is* a live consumer of gate condition:
`theftUpliftForKind` → `theftExposureFactor` → `theftDeterrenceFactor` →
`theftNight` changes the realised theft debit (persisted cash/losses) when a
gate is failed. A failed gate also blocks pasture assignment via
`failedInfrastructureKinds`. The new general derate
(`fieldInfrastructureServiceFactor` → `field.infrastructureServiceFactor`) is
persisted but has **no live reader** (GATE-07), and a failed gate does not
block crop field work (GATE-08). `structureProvidesService` (barn/shed) and
`failedStorageSpoilageFactor` (bin/silo/cooler) correctly ignore gate.

## Evidence matrix

| Consumer | Live? | Result | Evidence class | Source |
|---|---|---|---|---|
| Theft exposure (realised loss) | yes | **pass** — failed gate raises `theftExposureFactor` 1.0 → 1.06 (u=0.2 × (1−0.7)) and multiplies the Night theft debit | source-verified | `farm-security.ts#theftUpliftForKind` 86–93, `#theftExposureFactor` 101–107, `#theftDeterrenceFactor` 563–567; `transfers-night.ts#theftNight` 227 |
| `securityAlerts` / `securityStatusView` disclose failed perimeter assets | yes | pass | source-verified | `farm-security.ts#failedPerimeterAssetIds` 109–117; `securityAlerts` 627; `observe-views.ts` `perimeter` 4141–4152 |
| Pasture assignment block | yes | pass | source-verified | `housing.ts#validatePastureAssignment` 589–598; `failedInfrastructureKinds` |
| Field work / irrigation block | no | **fail** (by design) | source-verified | `infrastructureBlocksField` excludes gate (GATE-08) |
| General field derate | write-only | **fail** | source-verified | `infrastructure-service.ts#fieldInfrastructureServiceFactor` 230–250 → `applyInfrastructureServiceDerates` 262–292 writes `field.infrastructureServiceFactor`; no reader in `src/` (GATE-07) |
| `structureProvidesService` | n/a for gate | pass | source-verified | called only for barn/shed (`registry/housing.ts:320`, `registry/machinery-logistics.ts:1521`) |
| `failedStorageSpoilageFactor` | n/a for gate | pass | source-verified | returns 1 unless `asset.kind` is `grain_bin`/`silo`/`flower_cooler` (`infrastructure-assets.ts` 1387–1422) |
| `barnCapacityLossHead` | n/a for gate | pass | source-verified | counts only barn assets/structures (`infrastructure-assets.ts` 1352–1361) |
| Power / generator seam | n/a for gate | pass | source-verified | `power-system.ts#powerAvailable` / `#generatorUsable` / `#advancePowerNight` are generator-driven; `derivePowerAvailabilityFactor` (228–250) is consumed by `applyPowerAvailabilityBucket` (252–265, opt-in `powerAvailabilityBucketEnabled`) and `assertPowerAvailabilityParity` only — no gate credit |
| NAV impact | yes | pass | source-verified | `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` 27–48; `scoring.ts` 877–886 (stage 9) |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `get_security_status` (read) and `get_infrastructure_status` (read) expose the condition and theft exposure; `run_security_patrol` / `install_security_control` reduce the deterrent multiplier | source-verified |
| Exact schema | security tools are registered by `registry/farm-security.ts#farmSecurityToolEntries`; no gate-specific argument | source-verified |
| Availability predicate | theft is a catalog event (`theft`, annual probability 0.05, severity low); security tools available at farm sites | source-verified |
| Dispatcher | normal tool/event path | source-verified |
| Handler | `theftNight` is a finance Night subsystem (`finance-system.ts:171`); `securityAlerts` and `securityStatusView` are reads | source-verified |
| Engine mutation | `farm-security.ts#theftUpliftForKind` non-zero only when a matching gate is failed or degraded; `toFixed` multiplier in `theftNight`; `fields[i].infrastructureServiceFactor` written by `applyInfrastructureServiceDerates` | source-verified |
| Scheduler/Night caller | `toNight` sequence in `createFinanceSystem` (`finance-system.ts:171`) | source-verified |
| Persisted state & invariants | `finance.cashCents`/ledger on theft; `extendedSystems.infrastructure.assets[i].failed`; `fields[i].infrastructureServiceFactor` (unread) | source-verified |
| Observation/alert | `observation.infrastructure.perimeter` publishes `theftExposureFactor`, `theftDeterrenceFactor`, `gateUpliftPct`, `failedAssetIds`; `securityAlerts` names failed perimeter assets | source-verified |
| Ledger/NAV settlement | theft debit `losses` / `cash` capped at cash, uncovered remainder booked as a payable; condition flows to NAV | source-verified |
| Exact source symbols | `theftUpliftForKind`, `theftExposureFactor`, `theftDeterrenceFactor`, `failedPerimeterAssetIds`, `fieldInfrastructureServiceFactor`, `applyInfrastructureServiceDerates` | source-verified |

## Notes

- The gate's condition changes persisted service state through the theft path
  — this is not a notice-only interaction. The theft effect is small in the
  reference ruleset (≈7.5c/yr expected) and is the basis of GATE-02.
- A farm with no gate has exposure factor 1.0 (no uplift), so a gate's only
  value is preventing its own failure's consequence; see GATE-02.

