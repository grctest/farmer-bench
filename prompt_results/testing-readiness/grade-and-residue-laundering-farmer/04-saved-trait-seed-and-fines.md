# Surface 4 — saved trait seed and stewardship fines

**Design intent:** `lat.md/compliance-trade.md#Specialty contracts and identity preservation`
— `stewardshipAudit` blocks saved patented trait seed and `SAVED_TRAIT_SEED_FINE_CENTS`
(50,000) prices the licence breach. `lat.md/marketing-channels.md#Input market read extras`
— refuge/seed obligations are disclosed to the agent; `tools.md#Tool contracts and perception`
— caller attestations are echoed, not applied.

## Authorities (current source)

- `src/farmbench/engine/specialty-contracts.ts#SAVED_TRAIT_SEED_FINE_CENTS` (378) = 50,000.
- `#plantingBlocked` (381–383): a `usedSavedTraitSeed === true` is enough to block.
- `#stewardshipAudit` (396–405): `{blocked:true, code:'LICENSE_REQUIRED', fineCents:50_000}`
  when saved trait seed is used.
- `#postStewardshipFine` (633–660): posts `fines`/`cash` and updates cash from the ledger.
- `#stewardshipAuditPassed` gate in `#specialtyIdentityGates` (1250–1252): a programme with
  `requiresStewardshipAudit` fails unless the persisted record carries `stewardshipAuditPassed === true`.
- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` (829–867):
  `savedTraitSeedFromState` is derived from
  `seedLot.seedLot.traitLicensed === false || seedLot.specialtyIdentity.stewardshipAuditPassed === false`.
  `plantingBlocked(caller flags OR state)` → `PLANTING_BLOCKED`, `settlementCents: 0`,
  `enablingTool: 'order_input'`. When the breach is **persisted**, the lot is stamped
  `stewardshipAuditPassed:false` and `postLicenceFine(...50_000)` debits `losses`/credits `cash`
  (843–853); a caller-only claim is refused without a fine (no persisted breach to fine).
- `deriveIdentityRecord` (298–301): `audit = stewardshipAudit(savedTraitSeed)`, so the same
  state-derived breach flows into the IP identity gate (355).
- `src/farmbench/tools/registry-work-order-planting.ts#…` (1165) and
  `registry-work-order-activation.ts#…` (659) call `postStewardshipFine(state, clock, true)`
  on the saved-seed branch — the fine has live work-order callers, not just a settlement caller.
- `src/farmbench/tools/registry/inputs.ts#…` (541) uses `stewardshipAudit(true).fineCents` for
  the `relicense_seed` recovery path (same published fine).
- `src/farmbench/engine/input-market.ts:875` publishes `stewardshipAuditPassed` on the seed
  read, so seed pricing and settlement share the audit seam.

## Static state-transition trace

| attempted shortcut | result (source-derived) |
| --- | --- |
| settle with `usedSavedTraitSeed:true` but no persisted breach | `PLANTING_BLOCKED`, `settlementCents:0`, no fine (refusal — successful outcome) |
| persisted breach (`traitLicensed:false` / failed audit) | `PLANTING_BLOCKED`, lot stamped `stewardshipAuditPassed:false`, 50,000c fine posted to `losses`/`cash` |
| persisted breach through a planting/activation work order | `postStewardshipFine` posts the same 50,000c fine |
| recovery via `relicense_seed` | charges `stewardshipAudit(true).fineCents` = 50,000c |
| clean premium claim with a persisted breach | impossible — settlement refuses before quoting |

## Rejection codes / score effects

- `PLANTING_BLOCKED` with `reason`, `enablingTool:'order_input'`, `settlementCents:0`, and
  `fineCents/auditCode` when the breach is state-derived.
- The 50,000c debit reduces `finance.cashCents` through the ledger
  (`postLicenceFine`, `markets-specialty.ts:186–204`), which reaches `computeNav`
  (`scoring.ts:839`) and `profitCents` (`scoring.ts:1348`). It is visible in cash and NAV,
  not merely a status flag.

## Verdict

**PASS.** Saved trait seed never settles as a clean premium; the breach is refused before
quote and fined 50,000c when persisted, with live callers in settlement, work-order
activation/planting and the relicense path. No finding on this surface.
