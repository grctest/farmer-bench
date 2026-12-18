# Stage 2 — Field conversion and structure (`solar`)

**Verdict: Partially functional** (source-verified). Capital and decommission post once, the structure seam is real, and failure is non-destructive; but conversion does not refuse fields claimed by other enterprises, and a staged conversion blocks the whole field.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| Crop / converted field refused | `diversified-enterprises.ts#convertFieldToEnergy` lines 695–704 (`FIELD_HAS_CROP`, `ALREADY_CONVERTED`) | source-verified | Executed / recoverable |
| 20-site cap | `#convertFieldToEnergy` line 706 (`RECORD_CAP_EXCEEDED`) | source-verified | Reachable |
| Capital + 10% decommission posted once | `#convertFieldToEnergy` lines 757–784; `#decommissionBookingOnceKey`; `ledger.ts#postLedgerEntry` once-key short-circuit | source-verified | Executed / settled |
| Structure with resale seam created | `#convertFieldToEnergy` lines 800–810 (`resaleValueCents = capital × DIVERSIFIED_RESALE_SHARE`) | source-verified | Effective / settled |
| Failed conversion posts nothing | cash gate line 712, once-key gate 748–756 precede all postings | source-verified | Recoverable |
| Idempotency | `field.energyUse` seam plus `energy-capital:` / `decommission-book:` once keys | source-verified | Settled / durable |
| Other enterprise seams are NOT checked | `field-state.ts#FieldState` lines 222–249 vs gate lines 695–704 | source-verified | Gap (SO-CONVERT-OCCUPIED) |
| Staged conversion blocks all acres | `energyUse` writes no acreage; `agronomy.ts#createAgronomySystem` 1332–1338 / 2093–2094 | source-verified | Gap (SO-STAGED-BLOCK) |

## Complete trace

- **Public tool/action and schema.** `convert_field_to_energy` (order 130, domain `markets`, phase `M/A/E`) with a **hand-written closed schema**: `technology` (`enum: [...ENERGY_TECHNOLOGIES]`), `fieldId`/`field_id`, optional `acres`, `dry_run`; `required: ['technology']` plus an `anyOf` requiring one field-id spelling; `additionalProperties: false`. Handler reads `stringArgAny(input,'fieldId','field_id')`, `technology` and finite `acres`.
- **Registration / availability predicate.** Registered exactly once in `diversification.ts`; no `available`/`prerequisite`, so phase `M/A/E` admission is unconditional. Provider schema admits every handler argument (the hand-written schema exists precisely because the generated table lacked `technology`).
- **Handler.** `convertFieldToEnergy(state, fieldId, technology, state.clock, acres)` — checks technology, field existence, `cropStand`, `energyUse`, site cap, and cash (`INSUFFICIENT_FUNDS` names `borrow_operating_line`) before any posting.
- **Engine mutation.** Two balanced postings: `equipment` debit / `cash` credit for capital (`energy-capital:<asset-key>` once key); `losses` debit / `accounts_payable` credit for 10% decommission (`decommission-book:<asset-key>` once key). `finance.cashCents` is recomputed from `accountBalanceCents(ledger,'cash')`. Writes `field.energyUse = { technology, installedYearIndex, installedDay }`, appends an `EnergySite` with `capacityKw = round(acres × 12)`, `performanceRatio = 0.8`, and appends a structure `{ id: site.id, capacity: convertedAcres, condition: 100, resaleValueCents: capital × 0.6 }`.
- **Scheduler/Night caller.** None: conversion is a synchronous agent tool mutation; no work order is queued. `applyStructureWeatherDamage` later reaches the created structure through the live storm caller at `events.ts#applyStructureWeatherDamage` (stage 9).
- **Persisted state and invariants.** `extendedSystems.diversified.energySites`, `state.structures[]`, `field.energyUse`; ledger postings carry once keys. `assertStateInvariants → assertDiversifiedState` caps sites at 20 and validates capital/revenue/capacity/PR; `runTick` re-checks each tick.
- **Observation/alert.** `get_enterprise_status.energySiteStatus` discloses condition, capacity, PR, floor, export share, due day, liability and enabling tool; no conversion-success alert is required.
- **Ledger/NAV settlement.** Capital is a cash→asset swap; decommission sits in pooled `accounts_payable` and is read once by `computeNav` (stage 7) and discharged once at retirement (stage 7 / resolved SO-01).
- **Exact source symbols.** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`, `#energyConversionQuote`, `#decommissionBookingOnceKey`, `#diversifiedLifecycleKey`, `#nextDiversifiedAssetId`, `#DIVERSIFIED_DECOMMISSION_SHARE`, `#DIVERSIFIED_RESALE_SHARE`, `#MAX_ENERGY_SITES`; `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` order 130; `src/farmbench/engine/state/field-state.ts#FieldState`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`; `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## Findings

- **SO-CONVERT-OCCUPIED (Medium)** — see `findings-and-fixes.md`. The gate checks only `cropStand` and `energyUse`; `perennialBlock`, `enterpriseUse`, `protectedStructure`, `intercrop`, ponds and conservation-lease fields are not refused.
- **SO-STAGED-BLOCK (Medium)** — see `findings-and-fixes.md`. Staged acres are priced but `energyUse` has no acreage, so `createAgronomySystem` skips the entire field.
- **SO-CAP-HINT (Low)** — the 20-site refusal has no `data`/`enablingTool` pointing at `retire_enterprise`.

[Back to index](README.md).
