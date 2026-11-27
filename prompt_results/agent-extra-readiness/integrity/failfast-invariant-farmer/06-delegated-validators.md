# Stage 6 — Delegated validators

## Question

Are domain validators invoked on every tick, tool commit and persisted read, not only a subset?

## Intended contract

`lat.md/invariants.md#Foundation and extra:17-22`, `#Livestock and community:23-30`, `#Sensing, water, waste, manure:31-38`, `#Advanced systems:39-45`: the hub delegates to domain validators.

## Evidence

- **Source-verified:** `src/farmbench/engine/state/invariants.ts#assertStateInvariants:104-159` invokes ~50 delegates (e.g. `assertUniqueIds:109`, `assertLedger:147`, `assertLivestock:137`, `assertMarket:143`, `assertWorkOrders:151`, `assertSoils:152`). The delegates live in `invariants-foundation.ts`, `-extra.ts`, `-livestock.ts`, `-insurance.ts`, `-sensing-marketing-water.ts`, `-waste.ts`, `-advanced-systems.ts` and are imported by `invariants.ts`.
- **Runtime-probed:** direct hub calls rejected duplicate notice IDs (`state contains duplicate notice IDs`), negative cash via ledger mismatch, cash/ledger mismatch, and fractional inventory quantity (`inventory.L-001.quantity=1000.5`) — `out-integ.json`.
- **Source-verified gap:** those delegates run only where the hub runs (tick/effects/scheduler/facade/persisted-read), **not** on `invokeToolCore`'s direct state commit (Stage 2).

## Verdict

**Comprehensive on hub invocations; the subset gap is the tool commit (F1).** No separate finding at this stage.
