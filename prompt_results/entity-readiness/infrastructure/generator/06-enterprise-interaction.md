# Stage 6: Interaction with the enterprise it serves

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | power/status tools and notices expose the seam |
| Reachable | PASS | `powerAvailable` called by automation, security, herd work, diversified enterprises, scoring |
| Executed | PASS | `generatorInfrastructureFactor` is a live read of the generator asset |
| Effective | PARTIAL | primary power consequence is live; the general `field.infrastructureServiceFactor` persisted for the generator has **no live reader** (GN-02) |
| Observable and recoverable | PASS | `POWER_UNAVAILABLE` notice and paused-asset publication name enabling tools |
| Settled and durable | PASS | power state persisted; automation outputs/theft loss settle from persisted truth |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace (source-verified)

- **Public tool / action + schema.** `get_power_status` (operations.ts:976–1043, order 80, `phase: '*'`) exposes `available`, `generatorKw`, `generatorFuelL`, `autoTransfer`, `lowReserveAlert`; `get_infrastructure_status` (infrastructure.ts:418–470) exposes `serviceFactor: infrastructureKindFactor(state, 'generator', fieldId)` and `serviceAvailable`.
- **Registration / availability predicate.** Power seam installed by `installGenerator` on registration (stage 1); no separate automation asset is required: `generatorUsable` returns true when `automationAssets.assets` is absent or has no `generator_auto_transfer` asset, and requires such an asset to be conditioned > 0 when one exists (`power-system.ts:148–156`).
- **Handler / engine mutation.** `src/farmbench/engine/power-system.ts#generatorInfrastructureFactor` (125–136) is the **live consumer of the generator condition**: 0 when any `generator` is failed or `conditionPct <= GENERATOR_FAILED_CONDITION_PCT` (20), else 1. `#generatorUsable` (137–157), `#powerAvailable` (233–242) and `#derivePowerAvailabilityFactor` (193–213) all call it.
- **Scheduler/Night caller.** `automation.ts:574/635/768/820` skips powered automation rules and assets; `advancePowerNight` (859) burns fuel for carried nights. `farm-security.ts:218/467/502` drops powered security controls and `automation-assets.ts#installedSecurityCameras` (318–325) drops camera deterrence when `powerAvailable` is false; `theftDeterrenceFactor` (481–...) then raises realized theft loss through `finance/transfers-night.ts#theftNight`. `herd-work.ts:599/625` and `diversified-enterprises.ts:1140` also gate on it.
- **Persisted state and invariants.** `extendedSystems.power.{generatorKw,generatorFuelL,autoTransfer,outageDaysRemaining,availabilityFactor}` and `extendedSystems.infrastructure.assets[]`; `assertPowerAvailabilityParity` (invariants-extra.ts:446–463) validates the opt-in bucket.
- **Observation/alert.** `observation.infrastructure.power` (`observe.ts:3173–3178`, `observe-views.ts:2898–2916`) publishes fuel, kW, reserve hours and paused automation; `POWER_UNAVAILABLE` notice with `get_power_status` enabling tool.
- **Ledger/NAV settlement.** Powered automation produces no output when shed; `advancePowerNight` posts `utilities` debit / `cash` credit for fuel; theft loss is debited through `theftNight`; NAV power-continuity bucket is opt-in (`powerAvailabilityBucketEnabled`, see stage 9).

## Entity-specific checks

- `structureProvidesService` is called only for barn/shed (`housing.ts:319`, `machinery-logistics.ts:1512`) and `failedStorageSpoilageFactor` only for a linked bin/silo/flower cooler (`storage.ts:2435`, `market-system.ts:631`). The generator's service is **not** delivered through those helpers; it is delivered through `generatorInfrastructureFactor` → `powerAvailable`. Therefore the prompt's "no live read consumes the generator condition" scenario does **not** apply — a live read exists and changes persisted service state (power gate), not merely a notice.
- The service gate is binary: condition 21–99 does not derate power; only `failed` or `<= 20` disables it. This matches the published `GENERATOR_FAILED_CONDITION_PCT = 20` / `STRUCTURE_FAILED_CONDITION_PCT = 20` threshold, so it is not treated as a defect.
- **GN-02 (Medium):** `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` (242–271) writes `field.infrastructureServiceFactor` from `fieldInfrastructureServiceFactor`, which multiplies `infrastructureKindFactor('generator')` (derate floor 0) into a persisted per-field derate. A whole-source search finds no reader of that field seam: only the declaration (16), writer (262), its helper (210–233) and tool-level reads of the *function* `infrastructureServiceFactor(...)` (`infrastructure.ts:445`) — none read `field.infrastructureServiceFactor`. The generator's field-scoped persisted derate is therefore a dead write. Sibling audits rate the same cross-asset seam Medium (e.g. `prompt_results/entity-readiness/infrastructure/pump/findings-and-fixes.md#PU-GENERAL-DERATE-DEAD`).

## Findings

- GN-02 (Medium) — see [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
