# 06 — Wear, service and breakdown

## Scope

Dryer condition loss with running hours, mid-batch failure, removal of drying
capacity on failure, pre-failure alert, service work orders and burner/parts
replacement.

## Trace

| Gate | Tool / action & schema | Registration / availability | Handler | Engine mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Wear | none | — | — | no writer reduces `state.dryer.conditionPct` | `conditionPct` accepted by invariant | published read-only | — | `src/farmbench/engine/state/types.ts#DryerAssetState` | `source-verified` |
| Breakdown | none | — | — | no seeded roll sets `outOfService` | `outOfService` accepted by invariant | none | — | `src/farmbench/engine/state/invariants-extra.ts#assertDryerAssetState` | `source-verified` |
| Failure gate | `manage_storage action=dry_batch` | `storageToolEntries` 25 | `dryBatch` → `dryerIsServiced` | rejects with `DRYER_BROKEN` when `outOfService` or `conditionPct <= 0` | no mutation | `enablingTool: repair_infrastructure_asset` | none | `src/farmbench/tools/registry/storage.ts#dryerIsServiced` | `source-verified` |
| Service | `serviceDryer` engine only | no tool registration | — | resets condition 100 and clears `outOfService`, posts 15,000 c repairs/cash | `conditionPct` | none | repairs debit / cash credit | `src/farmbench/engine/infrastructure-assets.ts#serviceDryer` | `source-verified` |
| Parts/burner | none | — | — | none | — | — | — | — | `source-verified` |
| Pre-failure alert | none | — | — | no observation alert on dryer condition | — | — | — | `src/farmbench/engine/observe.ts#buildObservation` | `source-verified` |
| Broken capacity removal | `dry_batch` + Night controller | — | `dryBatch`; `autoGrainDrying` | both refuse/`AUTOMATION_DRYER_UNSERVICED` when not serviced | none | controller notice | none | `src/farmbench/engine/automation-effects.ts#autoGrainDrying` | `source-verified` |

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | partial | `DRYER_BROKEN` exists; no wear/service tool |
| Reachable | no | no way to reach an unserviced dryer in normal play |
| Executed | no | no wear/breakdown writer |
| Effective | no | condition never changes |
| Observable | no | no condition alert |
| Settled / durable | no | service never settles |
| Repeatable | no | — |

## Note

The prompt's "a failed dryer removes drying capacity and leaves the wet lot on
its holding clock" is true of the gate code, but the failure state is
unreachable because nothing ever writes it. `dryerServiceAdjustedBatch`'s
`serviceFactor` (condition/100) is also only called by tests.

## Status

- Outcome: **Not functional**. Finding GD-03.
