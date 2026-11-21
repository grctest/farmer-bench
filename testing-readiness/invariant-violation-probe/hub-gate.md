# Hub gate (`assertStateInvariants`)

**Verdict: PARTIAL.** The hub attributes rejected state to one subsystem with a precise `TypeError`, but several work-order shapes survive it, and the "every tick / every snapshot read" claim is only approximately true.

## Intent

`lat.md/invariants.md#Invariant hub` says the hub composes every domain assertion in a fixed order and is the only entry point; `lat.md/simulation.md#Farm state and invariants` and `lat.md/design-decisions.md#Immutable state` say it runs on every tick and validates every new state; `lat.md/cli-and-operations.md#Verification depth` adds that `verify-run` checks domain invariants on read. `lat.md/state-model.md#Core and extensions` defines the shape being guarded.

## Reality

`src/farmbench/engine/state/invariants.ts:88` (`assertStateInvariants`) runs 55 checks in fixed order (`:89-146`): schema version (`:89`), clock (`:92`), id uniqueness (`:93`, `:783-846`), non-negative/safe-integer sweep (`:94`, `:848-963`), finance, ledger (`:121`, `:692-706`), compliance, waste, work orders (`:125`, `:438-537`), soils/crops, community, sensing/water, foundation seams, advanced systems (`:143`), infrastructure. Each failure throws one message naming the failing subsystem (e.g. `ledger cash must equal the finance cash balance`, `:695`).

Call sites: `facade.ts:153` (createRun), `facade.ts:208` (restoreRun), `facade.ts:267` (endPhase), `tick.ts:94` (runTick), `effects.ts:113` (applyEffects), `scheduler/index.ts:631`, `scenario.ts:457`, `verify-run.ts:28`. **Not** called by `facade.ts:308-319` `snapshot()` (it only hashes via `stateHash`), so "every snapshot read" applies to `restoreRun`/`verify-run`, not the in-memory snapshot cache. `facade.ts:263-267` computes `validate` as `validateAlways || phase === 'night'`, so `endPhase` itself validates night-only; in practice `applyEffects` re-validates inside tick systems, so most day ticks still trip the gate (probe: injecting a cash/ledger mismatch threw on the first morning `endPhase`, both directly and through the dispatcher).

## Probe evidence

Script `probe-hub.ts` (`/workspace/.tools/bun /tmp/opencode/invariant-violation-probe/probe-hub.ts`), seed 1, direct mutation of `run.state`:

```
BASE schemaVersion=1 notices=0 workOrders=0
schemaVersion=2: FIRED [TypeError] state schemaVersion must be 1
duplicate notice ids: FIRED [TypeError] state contains duplicate notice IDs
negative inventory quantity: FIRED [TypeError] state contains a negative or unsafe quantity: inventory.L-001.quantity=-5
fractional inventory quantity: FIRED [TypeError] state contains a negative or unsafe quantity: inventory.L-001.quantity=1.5
cash/ledger mismatch: FIRED [TypeError] ledger cash must equal the finance cash balance
storage unit mismatch (root crop NEW-1): FIRED [TypeError] inventory lot L-001 unit does not match storage ROOT-STORE-7
forward contract type=hta (CH-13): FIRED [TypeError] forward contract FWD-HTA-1 is invalid
settled contract deliveredQuantity=0 (CH-14): FIRED [TypeError] forward contract FWD-FM-1 is invalid
water date year-only (irrigate legacy): FIRED [TypeError] water.lastIrrigation date is invalid
unsorted + overlapping coverage runs: NO GUARD FIRED (state survives invalid)
unknown work-order operation: NO GUARD FIRED (state survives invalid)
```

The contract and storage messages are the same guards that v2 records as *reached by tool calls*: `agent-readiness-v2/coop-hedging-farmer/findings-and-fixes.md#CH-13` and `#CH-14` (current tree fixes them at the tool/engine layer — see `marketing-contracts.ts:368-375` and `advanced-systems.ts:1199-1238`), and `agent-readiness-v2/root-crop-storage-farmer/findings-and-fixes.md#NEW-1` (current tree fixes auto-provisioned units at `storage.ts:71-99`). The water-date guard is the one `agent-readiness-v2/crops-only-farmer/findings-and-fixes.md#F-01` describes; `water-rights.ts:74-89` now writes both date fields, so the live tool path is clean, but injected year-only state still trips `invariants-sensing-marketing-water.ts:404-405`.

`assertCoverageInvariants` is not called by `assertStateInvariants` or by `assertWorkOrders` (`invariants.ts:438-537`); it is only called inside `advanceWorkOrder` (`work-orders.ts:800,884`). `WORK_ORDER_OPERATIONS` (`work-orders.ts:15-38`) is type-level only; `assertWorkOrders` validates status/effect coupling but never checks `operation` membership. Both invalid forms survive a full hub call — see `scheduler.md`.

## Classification

| Probe | Class |
|---|---|
| schema, ids, money, ledger, contract status, water date, storage unit | guarded |
| coverage run order/overlap | unguarded by hub (guarded locally by `assertCoverageInvariants`) |
| unknown operation | unguarded by hub |
| snapshot reads | partial (`restoreRun`/`verify-run` guard; cached `snapshot()` does not) |
