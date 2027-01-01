# Stage 3 — Saved seed

## Scope and verdict

`SAVED_TRAIT_SEED_FINE_CENTS` (50,000¢) should post once and `plantingBlocked` should refuse a saved-seed replant.

**Verdict: Partially functional (source-verified).**
- Exposed: `plant_field`, `start_work_order`, `plant_field`, `relicense_seed`, `settle_specialty_contract` are registered and provider-visible.
- Reachable: a saved-seed lot is minted by `order_input` with `savedSeed: true` (defaults `traitLicensed: false`), so the refusal path is reachable.
- Executed: `createPlantingWorkOrder` and `start_work_order` check the lot's persisted `traitLicensed === false`, post the fine and return `LICENSE_REQUIRED`; `plantingBlocked` is also called on a caller flag, and `settle_specialty_contract` checks the seed chain.
- Effective: **no.** The fine is not per-lot idempotent (every retry posts another 50,000¢; SP-01), the activation gate additionally trusts caller `usedSavedTraitSeed`/`savedTraitSeed` flags, and a caller can bypass the whole mechanism at order time by passing `traitLicensed: true` alongside `savedSeed: true` (SP-05).
- Observable / recoverable: refusal data carries `seedLotId`, `fineCents`, `reason` and `enablingTool: 'relicense_seed'`.
- Settled / durable: the fine posts `losses`/`cash` and cash is recomputed from the ledger.
- Repeatable / economical: refusal is repeatable and non-destructive to inventory except for the repeated fine.

## Evidence matrix

| Loop element | Exact source | Evidence class |
|---|---|---|
| Public tools | `plant_field` `field-work.ts:255`; `start_work_order` `registry-work-order-activation.ts`; `relicense_seed` `inputs.ts:516`; `settle_specialty_contract` `markets-specialty.ts:820` | source-verified |
| Constant | `SAVED_TRAIT_SEED_FINE_CENTS = 50_000` `specialty-contracts.ts:392` | source-verified |
| Refusal helper | `plantingBlocked` `specialty-contracts.ts:395`; `stewardshipAudit` `:410` | source-verified |
| Fine posting | `postStewardshipFine` `specialty-contracts.ts:646` (calls `postLedgerEntry` with no `onceKey`); `postLicenceFine` `markets-specialty.ts:200` | source-verified |
| Handler (creation) | `createPlantingWorkOrder` `registry-work-order-planting.ts:1218-1230` | source-verified |
| Handler (activation) | `start_work_order` `registry-work-order-activation.ts:712-744` | source-verified |
| Handler (settlement) | `settle_specialty_contract` `markets-specialty.ts:848-882` (`plantingBlocked(...)` with caller flags + `savedTraitSeedFromState`) | source-verified |
| Seed order default | `mintOrderedSeedLot` `input-market.ts:541` (`traitLicensed = !saved`), `placeInputOrder` `:868-876` (`stewardshipAuditPassed` false for saved) | source-verified |
| Persisted state | `SeedLotState.traitLicensed`, `seedLot.certified`, `SeedLotState.contamination` `foundation-seams.ts:193`; `specialtyIdentity.stewardshipAuditPassed` `specialty-contracts.ts:1170` | source-verified |
| Scheduler / activation | `start_work_order` → `activateWorkOrder` path; the fine is posted at activation when the lot is not licensed | source-verified |
| Invariants | `assertInventorySeams` `invariants-foundation.ts:153` (traitLicensed boolean) | source-verified |
| Observation / alert | `LICENSE_REQUIRED` data with `enablingTool: 'relicense_seed'`; `seedDeskView` saved-seed holds (`observation.ts:4818`) is operator/web only | source-verified |
| Ledger / NAV | `postStewardshipFine` debits `losses` and credits `cash`; cash = `accountBalanceCents(ledger,'cash')`; NAV carries the lot at book value | source-verified |

## Trace details

1. **Creation.** `createPlantingWorkOrder` inspects the named `seedLotId`; if `lot.seedLot?.traitLicensed === false`, it calls `postStewardshipFine(state, clock, true)`, returns the fined state with `code: 'LICENSE_REQUIRED'`, `enablingTool: 'relicense_seed'`. Because the dispatcher commits the handler's returned state even on a non-OK code, the fine posts.
2. **Activation.** `start_work_order` first refuses when the caller passes `usedSavedTraitSeed: true` or `savedTraitSeed: true` via `plantingBlocked`, then re-checks `plantEffect.seedLotId`'s lot for `traitLicensed === false` and fines again.
3. **Settlement.** `settle_specialty_contract` computes `savedTraitSeedFromState` from the harvest lot's seed chain (`seedLot.traitLicensed === false || specialtyIdentity.stewardshipAuditPassed === false`), fines, marks the lot `stewardshipAuditPassed: false`, and returns `PLANTING_BLOCKED` with `settlementCents: 0`.
4. **No once-key.** `postStewardshipFine` calls `postLedgerEntry(ledger, clock, memo, entries)` with no `onceKey`; the ledger accepts an optional `onceKey` (`ledger.ts:150-160`), so every retry posts another 50,000¢. This is SP-01.
5. **Caller bypass.** `order_input` reads caller `traitLicensed` (`inputs.ts:265-270`) and `mintOrderedSeedLot` uses it over the saved-seed default (`input-market.ts:576-590`), so `{savedSeed: true, traitLicensed: true}` yields a cheap saved lot with no licence breach and no fine. This is SP-05.

## Gate check

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass |
| Effective | Fail (non-idempotent fine SP-01; caller licence bypass SP-05) |
| Observable / recoverable | Pass (`LICENSE_REQUIRED`, `fineCents`, `enablingTool`) |
| Settled / durable | Partial (ledger balanced; repeated fines corrupt the intended one-time cost) |
| Repeatable / economical | Partial (refusal repeats; cost is wrong on retry) |

## Post-remediation status (2026-12-31)

See `findings-and-fixes.md#implementation-status` and `verification.md#post-remediation-verification-2026-12-31`. The original stage verdict above is preserved as the pre-remediation audit record; the current implementation is functional and regression-tested.
