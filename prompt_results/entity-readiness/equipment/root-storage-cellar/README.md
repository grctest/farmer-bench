# Ventilated root cellar / root store — individual-entity audit

Audit target: the `ROOT-STORAGE-n` / `ROOT-STORE-n` ventilated root cellar as a single simulated entity, end to end, per `plan-prompt/equipment-34-root-storage-cellar.md`.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: Partially functional.** Real weight-unit storage, cwt shrink, storability grading, storm/flood structure damage, structure repair and grade-linked sale settlement all reach persisted state and cash. Cure/hold settings, frost/warm exposure, failed-cellar spoilage, cellar resale and the advertised build schema are not live loops.
- **Economic result: Not verifiable.** No dispatcher/provider probe was run (not authorized), no root-specific 365-day baseline is committed, and build cost is caller-supplied. Technical reachability is source-verified; profitability is not claimed.

## Scope and persona

Fixed seed recorded for evidence: `root-storage` / `root-storage-reject` (header-only, from the committed test, **committed-artifact**; not executed here). Ruleset `standard`; opening scenario `CANONICAL_OPENING_ID` (`engine/state/opening-scenarios.ts`); horizon 365 days / 1460 ticks. Scope is potato and sugar-beet storage only; grain, dairy, greenhouse and processing are out of scope except shared storage/sale plumbing.

## Method and evidence labels

Source-first: registry → exported schema → availability → dispatcher validation/normalization → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants, then prior audits consulted only for ID preservation. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (leads only). Dispatcher probes were **not** authorized; runtime behavior is **not re-probed**.

## Severity counts

Critical 0 · High 7 · Medium 5 · Low 1

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity, catalog, acquisition | [stage-01-identity-catalog-acquisition.md](stage-01-identity-catalog-acquisition.md) | Partially functional |
| 2 Capability and compatibility | [stage-02-capability-compatibility.md](stage-02-capability-compatibility.md) | Fully functional |
| 3 Best and worst conditions | [stage-03-best-worst-conditions.md](stage-03-best-worst-conditions.md) | Partially functional |
| 4 Settings and calibration | [stage-04-settings-calibration.md](stage-04-settings-calibration.md) | Not functional |
| 5 Operation and capacity | [stage-05-operation-capacity.md](stage-05-operation-capacity.md) | Partially functional |
| 6 Wear, service, breakdown | [stage-06-wear-service-breakdown.md](stage-06-wear-service-breakdown.md) | Partially functional |
| 7 Repair and parts | [stage-07-repair-parts.md](stage-07-repair-parts.md) | Partially functional |
| 8 Winter, cold, storm exposure | [stage-08-winter-cold-storm.md](stage-08-winter-cold-storm.md) | Partially functional |
| 9 Crop/livestock/storage interaction | [stage-09-crop-livestock-interaction.md](stage-09-crop-livestock-interaction.md) | Fully functional |
| 10 Resale, auction, NAV | [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md) | Partially functional |
| 11 Failure modes and recovery | [stage-11-failure-recovery.md](stage-11-failure-recovery.md) | Partially functional |
| 12 Profit, invariants, repeatability | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | Partially functional |

## Top findings

- **RSC-01 (High):** `build_root_storage` exported schema omits `capacity`/`capacityUnit` — advertised build action is not callable by a schema-conformant provider.
- **RSC-02 (High):** build `costCents` is caller-supplied (`0` accepted) and sets NAV basis directly; no catalog price, no owner-hour debit.
- **RSC-03 (High):** two competing creation paths mint `ROOT-STORAGE-n` and `ROOT-STORE-n`; the auto-created store has zero resale basis and no cash entry.
- **RSC-04 (High):** cure/hold temperature, humidity, ventilation and cure/clamp timers are emitted as advisory data only; Night decay reads elapsed days and storability, not settings.
- **RSC-05 (High):** `failedStorageSpoilageFactor` counts failed grain bins/silos only, so a failed cellar spoils roots at healthy rates.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
