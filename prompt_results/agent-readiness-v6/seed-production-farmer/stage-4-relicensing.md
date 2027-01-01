# Stage 4 — Relicensing

## Scope and verdict

`relicense_seed` in `inputsToolEntries` should restore a legitimate purchase at a state-derived quote, echoing caller prices as ignored.

**Verdict: Partially functional (source-verified).**
- Exposed: `relicense_seed` is a single registry entry (`inputsToolEntries`, order 51.15), `domain: inputs`, `phase: 'M/A/E'`, provider-visible, exported, non-placeholder.
- Reachable: no availability predicate; always callable in M/A/E.
- Executed: yes — handler flips `seedLot.traitLicensed` to `true` via `relicenseSeedLot` and posts the 50,000¢ stewardship fine.
- Effective: **partially.** It unblocks planting (`createPlantingWorkOrder` only checks `traitLicensed`), but it does not clear the persisted `specialtyIdentity.stewardshipAuditPassed: false` flag, so `settle_specialty_contract` still treats the lot as a saved-trait-seed breach and fines again (SP-07). It is not per-lot idempotent (calling twice posts two fines) and charges already-licensed lots. There is no "state-derived quote" and no ignored-price echo in the response.
- Observable / recoverable: returns `{seedLotId, traitLicensed: true, fineCents}`; `INSUFFICIENT_FUNDS` names `enablingTool: 'borrow_operating_line'`; `UNKNOWN_ID` for a bad lot id.
- Settled / durable: posting is `losses` debit / `cash` credit; cash re-derived from the ledger.
- Repeatable / economical: repeated calls burn cash without limit (SP-07).

## Evidence matrix

| Loop element | Exact source | Evidence class |
|---|---|---|
| Public tool | `relicense_seed` `src/farmbench/tools/registry/inputs.ts:516` (`domain: inputs`, `phase: 'M/A/E'`) | source-verified |
| Registration | `inputsToolEntries` spread into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:198`; visible via `providerVisibleTools` | source-verified |
| Availability predicate | none (`available` undefined) | source-verified |
| Handler | `inputs.ts:524-590` | source-verified |
| Engine mutation | `relicenseSeedLot` `src/farmbench/engine/input-market.ts:528` (`{...seedLot, traitLicensed: true}`) | source-verified |
| Fine authority | `stewardshipAudit(true).fineCents` `specialty-contracts.ts:410`; `SAVED_TRAIT_SEED_FINE_CENTS` `:392` | source-verified |
| Persisted state | `seedLot.traitLicensed`, `specialtyIdentity.licensingReceipt` (ad-hoc string) `specialty-contracts.ts:1170`; `licensingReceipt` read by `seedDeskView` `observation.ts:4838` | source-verified |
| Ledger | `postLedgerEntry(..., [{losses debit},{cash credit}])` `inputs.ts:555` (no `onceKey`) | source-verified |
| Invariants | `assertInventorySeams` validates `traitLicensed` boolean; no rollback for repeated fines | source-verified |
| Observation | `get_input_market` seed shortage alerts; `seedDeskView` `licensingReceipt` string; no core-observation alert for relicensed-lot settlement block | source-verified |
| Schema | `inputActionSchema('relicense_seed')` — closed; admits `seed_lot_id` only, not `seedLotId` (SP-10) | source-verified |

## Trace details

1. **Input.** The handler reads `seedLotId` then `seed_lot_id` (`stringArgAny`). A provider following the tool description ("call this tool with the inventory seedLotId") sends `seedLotId`, which the closed exported schema rejects (`additionalProperties: false`, `seedLotId` absent, `seed_lot_id` present). This is SP-10.
2. **State checks.** It finds the lot and requires `lot.seedLot !== undefined`. It does **not** require `traitLicensed === false`, does **not** check the receipt, and does **not** clear `specialtyIdentity.stewardshipAuditPassed`.
3. **Fine.** The fine is always `stewardshipAudit(true).fineCents` (50,000¢); the lot's actual state is never consulted. A second call on the same lot posts another 50,000¢.
4. **Mutation.** `relicenseSeedLot` returns `{...lot.seedLot, traitLicensed: true}` and the lot gains `specialtyIdentity.licensingReceipt = 'seed_receipt:<lotId>'`. The receipt is an ad-hoc application string, not a typed record or once-key.
5. **Downstream.** Planting creation and activation inspect only `traitLicensed` and now pass. Settlement's `savedTraitSeedFromState` (`markets-specialty.ts:853-854`) reads both `traitLicensed === false` and `specialtyIdentity.stewardshipAuditPassed === false`; because the order stamped `stewardshipAuditPassed: false` and relicense never clears it, settlement still fires `postLicenceFine` and returns `PLANTING_BLOCKED`.

## Gate check

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass |
| Effective | Fail (settlement audit flag not cleared SP-07; non-idempotent; schema mismatch SP-10) |
| Observable / recoverable | Partial (no list/lookup of licensing receipt state in the core observation; UI only) |
| Settled / durable | Partial (ledger balanced; repeated fines) |
| Repeatable / economical | Fail (repeated calls burn 50,000¢ each) |

## Post-remediation status (2026-12-31)

See `findings-and-fixes.md#implementation-status` and `verification.md#post-remediation-verification-2026-12-31`. The original stage verdict above is preserved as the pre-remediation audit record; the current implementation is functional and regression-tested.
