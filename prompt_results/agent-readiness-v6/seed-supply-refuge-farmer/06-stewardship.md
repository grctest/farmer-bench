# 64 Stage 6 — Stewardship (saved seed, trait licence, germ test, relicense)

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `order_input` seed-lot keys; `relicense_seed` order 51.15 phase M/A/E, schema via `inputActionSchema('relicense_seed')` | `tools/registry/inputs.ts:266-364,513-602` |
| Registration | `inputsToolEntries` (order_input 51, relicense_seed 51.15) | `inputs.ts:154` |
| Handler | Mint: `mintOrderedSeedLot(lotId, clock, options)` — defaults certified: germ 92, vigor .92, purity .99, climate_controlled, tested, traitLicensed=!saved; saved: germ 75, vigor .8, ambient_shed, untested unless `germTested`, traitLicensed=false unless explicit. Validation errors for out-of-range germ/vigor/purity/storage/harvestYear | `engine/input-market.ts#mintOrderedSeedLot:521-575`, `#SeedLotOrderOptions:271` |
| Mutation | Delivery copies `seedLot`+`specialtyIdentity{approvedSkuId, refuge?, stewardshipAuditPassed:(traitLicensed??!saved)!==false}` to inventory lot. Planting: named lot with `traitLicensed===false` → `postStewardshipFine(state,clock,true)` (50,000c, debit `fines`/credit `cash`) and return `{state:fined.state, code:'LICENSE_REQUIRED', data:{fineCents, enablingTool:'relicense_seed'}}`. Activation path same (`registry-work-order-activation.ts:678-690`). Untested saved seed → warning string, priced downstream (0.8 establishment, per comments) | `input-market.ts:837-902,1029`; `tools/registry-work-order-planting.ts:941-999`; `specialty-contracts.ts#postStewardshipFine:612`, `#stewardshipAudit:363` |
| Night caller | Germ-test age evaluated at planting (365-day staleness warning); no Night germ-test expiry mutation found | `planting.ts:987-999` |
| State | `inventory[].seedLot{lotKey,germinationPct,vigor,purity,harvestYear,storageCondition,certified,traitLicensed?,germTestYearIndex/Day?}`; `specialtyIdentity.licensingReceipt?` | `input-market.ts:560-574` |
| Observation | Planting refusal data names `relicense_seed`; order result carries scheduled `seedLot` | `planting.ts:943-952` |
| Ledger/NAV | Fine is balanced `fines` debit/`cash` credit, cash recomputed via `accountBalanceCents`. **Dispatcher commits handler state even on rejection** (`session.run=nextRun` unconditional after invoke, `runner/dispatcher.ts:1743`), so the fine posts on a refused call. No once-key in `postStewardshipFine` → repeat attempts re-post 50,000c each | `specialty-contracts.ts:619-638`; `dispatcher.ts:1653-1743` |
| Evidence class | source-verified | — |
| Gate verdict | **Partial, with High-severity recovery defect** | below |

## The dead recovery: `relicense_seed`

Handler (`inputs.ts:523-600`) requires
`programsState.applications` to contain ``seed_receipt:<seedLotId>`` else
`LICENCE_REQUIRED{requiredReceipt, enablingTool:'order_input'}`.
Grep over `src/farmbench/**/*.ts`: `seed_receipt:` occurs **only** at the
read site (`inputs.ts:541`) and as the value written into
`specialtyIdentity.licensingReceipt` **after** the check passes (`:584`).
No order, planting, payment or Night path ever appends the receipt marker.
Therefore `relicense_seed` can never return OK through the public surface
(unless a fixture pre-seeds state). The named enabling tool `order_input`
does not create the receipt either. This is worse than a missing feature:
the refusal message directs the agent to a dead tool, and each planting/
activation attempt on the unlicensed lot re-posts the fine.

Related settlement gate (live): `specialtyIdentityGates.audit` =
`approvedSkuIds empty || stewardshipAuditPassed===true`
(`specialty-contracts.ts:1217-1218`) — saved trait seed ordered with
`traitLicensed:false` mints `stewardshipAuditPassed:false`, so specialty
settlement identity fails closed. That part is functional.

## Gate verdicts

- **Exposed: Pass** for minting keys (handler reads them; closed-schema
  parity caveat from 02 applies), **Fail** for recovery (advertised tool dead).
- **Reachable: Partial** — saved/trait lots reachable via `savedSeed:true,
  traitLicensed:false`; relicense unreachable.
- **Executed: Partial** — mint + fine execute; relicense never executes its
  mutation (fine double-post guard absent).
- **Effective: Partial** — licence breach is priced/blocked at planting and
  activation (both outlets, same code `LICENSE_REQUIRED`); but no lawful
  cure exists, so the block is permanent for that lot.
- **Observable/recoverable: Fail** — refusal names a dead enabling tool;
  rejection is destructive (fine commits) and repeatable (no once-key),
  violating the non-destructive-rejection gate.
- **Settled/durable: Partial** — fine posts once per attempt (balanced),
  lot identity persists; relicense success path (ledger fine + lot flip via
  `relicenseSeedLot`) is unreachable code today.
- **Repeatable/economical: Fail** for saved-trait lots; certified lots unaffected.

Finding → **64-H1** (dead relicense + repeatable fine). Fix in findings file.
