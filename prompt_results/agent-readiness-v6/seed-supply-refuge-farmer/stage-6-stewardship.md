# Stage 6 — Stewardship

Trace `savedSeed`, `traitLicensed`, `germTested`, named seed lots,
`relicense_seed`, planting refusal/fine, and stewardship audit settlement.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Seed-lot args in `order_input` (`inputs.ts:266-364`); `relicense_seed` (`inputs.ts:516`) |
| Reachable | Pass (source) | Seed category only; receipt required to relicense |
| Executed | Pass (source) | `mintOrderedSeedLot` (`input-market.ts:538`), `relicenseSeedLot` (`input-market.ts:528`) |
| Effective | Pass (source) | `traitLicensed` defaults false for saved seed (`input-market.ts:573`); `plantingBlocked` gates activation |
| Observable/recoverable | Pass (source) | `LICENCE_REQUIRED` names `order_input`; `relicense_seed` clears the breach |
| Settled/durable | Pass (source) | Fine posted to `losses`/`fines` + cash (`inputs.ts:561`; `specialty-contracts.ts:650`) |
| Repeatable/economical | Not re-probed | Fine economics not measured |

## Trace

- **Tool/schema.** `savedSeed|saved_seed|farmSaved`, `germTested|germ_tested`,
  `traitLicensed|trait_licensed`, `germinationPct`, `storageCondition`,
  `harvestYear`, `vigor`, `purity`.
- **Handler.** `mintOrderedSeedLot` mints a named lot keyed by order id
  (`input-market.ts:538-592`); saved seed defaults to 75% germination, 0.8 vigor,
  ambient storage and `traitLicensed:false`.
- **Engine mutation.** Lot rides the scheduled delivery (`input-market.ts:917`)
  into inventory (`input-market.ts:1107`).
- **Scheduler/Night caller.** Planting activation: `plantingBlocked(...)`
  (`src/farmbench/tools/registry-work-order-activation.ts:642`); specialty
  settlement `stewardshipAudit` (`specialty-contracts.ts:401`) and
  `postStewardshipFine` (`specialty-contracts.ts:650`).
- **Persisted state/invariants.** `specialtyIdentity.stewardshipAuditPassed`
  (`input-market.ts:874`); `licensingReceipt` on relicense (`inputs.ts:582`).
- **Observation/alert.** `LICENSE_REQUIRED` / `SEED_REFUGE_SHORTFALL`.
- **Ledger/NAV.** `SAVED_TRAIT_SEED_FINE_CENTS = 50_000` (`specialty-contracts.ts:383`).
- **Source symbols.** `relicenseSeedLot`, `mintOrderedSeedLot`, `plantingBlocked`,
  `stewardshipAudit`, `postStewardshipFine`.
- **Evidence class.** source-verified.

## Notes

Stewardship is the strongest sub-loop: named lots, licence defaults, explicit
relicensing and a priced fine all trace to live callers. The refuge half of the
same audit is the inert part (Stage 3). Stage verdict: **implemented, runtime not
re-probed.**

Enhancement pass: the recoverability claim is only half true. `relicense_seed`
clears `seedLot.traitLicensed` (`input-market.ts:528-530`) but not
`specialtyIdentity.stewardshipAuditPassed`, which `settle_specialty_contract`
stamps `false` on a refusal (`markets-specialty.ts:832-848`) and the gate keeps
reading (`:832-835`). After relicensing, settlement stays blocked. This is the
same defect as NEW-01 in `seed-production-farmer`; fix it once in the shared
`relicense_seed` tool.
