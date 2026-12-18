# Stage 3 — Saved seed

**Question:** Does `SAVED_TRAIT_SEED_FINE_CENTS` post once and does `plantingBlocked` refuse a saved-seed replant?

**Verdict: Broken (source-verified).** The constant and helpers are live, but (a) the fine is posted with **no per-lot once key** from three distinct handlers whose rejection codes are still committed by the dispatcher, so one lot can be fined repeatedly, and (b) the activation gate reads a **caller-supplied** saved-seed flag, while `order_input` lets a caller mint saved seed already marked `traitLicensed: true`, bypassing the fine entirely (SP-05).

## Evidence matrix

| Claim | Evidence class | Source symbol / line |
|---|---|---|
| `SAVED_TRAIT_SEED_FINE_CENTS = 50_000` | source-verified | `specialty-contracts.ts#SAVED_TRAIT_SEED_FINE_CENTS` 378 |
| `plantingBlocked(true)` returns true | source-verified | `specialty-contracts.ts#plantingBlocked` 381–383 |
| `stewardshipAudit(true)` returns blocked + fine | source-verified | `specialty-contracts.ts#stewardshipAudit` 396–405 |
| `postStewardshipFine` posts `fines`/`cash` with **no onceKey** | source-verified | `specialty-contracts.ts#postStewardshipFine` 633–659; `ledger.ts#postLedgerEntry` 150–175 (onceKey optional at 155) |
| Plant-create posts the fine on `LICENSE_REQUIRED` | source-verified | `registry-work-order-planting.ts` 1164–1175 |
| Activation posts the fine on `LICENSE_REQUIRED` | source-verified | `registry-work-order-activation.ts` 658–669 |
| Specialty settlement posts a second fine helper `postLicenceFine` also without onceKey | source-verified | `markets-specialty.ts#postLicenceFine` 186–204, called at 848 |
| Dispatcher commits `result.state` even when `result.code` is a rejection | source-verified | `runner/dispatcher.ts` 1608–1641 (`let nextState = result.state … let nextRun = {…, state: nextState}`) |
| Activation's first gate uses caller `usedSavedTraitSeed`/`savedTraitSeed` flags | source-verified | `registry-work-order-activation.ts` 636–650 |
| `order_input` accepts caller `savedSeed`, `traitLicensed`, `germTested` | source-verified | `tools/registry/inputs.ts` 269–284, 345–364 |
| `mintOrderedSeedLot` honors caller `traitLicensed` even when saved | source-verified | `input-market.ts#mintOrderedSeedLot` 544, 574–587 |
| Saved seed defaults to `traitLicensed:false`, `certified:false`, 75% germination, 0.8 vigor | source-verified | `mintOrderedSeedLot` 545–559, 586 |

## Complete trace

- **Public tool / exact schema:** `order_input` (inputs domain, `M/A/E`), `inputActionSchema('order_input')` — generated keys include `savedSeed`, `traitLicensed`, `germinationPct`, `purity`, `storageCondition`, `germTested`, `refugeAcres` (`inputs.ts` 156–164, 264–364). `plant_field`'s handler reaches fine path via seed lot; `activate_work_order` reaches fine path via `activateOperationWorkOrder`.
- **Registration / availability:** single entries; provider-visible; `order_input` at order 51, `activate_work_order` at order 12, `plant_field` at order 11.
- **Handler:** saved-seed order → `placeInputOrder` → `mintOrderedSeedLot`; the resulting `seedLot` seam carries `traitLicensed` (possibly caller-set true). Plant-create (1159–1175) and activation (653–670) both check `lot.seedLot?.traitLicensed === false` and call `postStewardshipFine(state, clock, true)`. Activation's earlier branch (636–650) blocks only if the **caller** passes `usedSavedTraitSeed`/`savedTraitSeed` true.
- **Engine mutation:** each `postStewardshipFine` call appends a balanced posting (`fines` debit / `cash` credit) and rewrites `finance.cashCents` from ledger balance. No state field records that the fine was already paid for that lot.
- **Scheduler / Night:** no Night system applies or dedupes the fine; it is purely tool-call time.
- **Persisted state / invariants:** `seedLot.traitLicensed` and `certified` on the inventory lot; ledger postings carry no `onceKey`; `invariants-foundation.ts` validates only boolean type (163–165).
- **Observation / alert:** refusal `data` reports `fineCents`, `reason`, `enablingTool: 'relicense_seed'` (planting.ts 1173); activation refusal reports `fineCents` without a recovery hint (activation.ts 663–668). `get_inventory` exposes the lot; saved-seed suggestion appears in the UI (`_astro/src/game/suggestions.ts` 352–360).
- **Ledger / NAV settlement:** fine debits `losses`/`fines` and credits cash — a real cash loss. Repeated calls multiply the loss; caller-`traitLicensed:true` saves avoid it. NAV counts reduced cash through `computeNav`.
- **Exact source symbols:** `SAVED_TRAIT_SEED_FINE_CENTS`, `plantingBlocked`, `stewardshipAudit`, `postStewardshipFine`, `mintOrderedSeedLot`, `createPlantingWorkOrder`, `activateOperationWorkOrder`, `postLicenceFine`.

## Gate assessment

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass | Constants/helpers exported via `public/engine.ts` and `api-manifest.json` |
| Reachable | Pass | `order_input`, `plant_field`, `activate_work_order` all reachable |
| Executed | Fail | Fine posts without idempotency; caller flag drives one gate |
| Effective | Fail | Fine can repeat or be avoided; `plantingBlocked` is not authoritative on the caller-flag path |
| Observable & recoverable | Partial | `enablingTool: relicense_seed` disclosed on create path, not on activation path |
| Settled & durable | Fail | Multiple identical postings survive ticks/phases/years; no dedupe seam |
| Repeatable & economical | Fail | A saved-seed replant cannot be retried safely |

**Finding links:** SP-01 (High), SP-05 (High), SP-04 (Medium). See [findings-and-fixes.md](findings-and-fixes.md).
