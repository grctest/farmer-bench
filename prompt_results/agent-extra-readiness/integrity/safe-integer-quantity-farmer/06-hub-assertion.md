# Stage 6 — Hub assertion: does `assertStateInvariants` check every quantity and money field on each commit?

**Question.** Confirm that the invariant hub scans every inventory quantity and money field on every commit.

## Where the hub runs (source-verified)

- **Every tool commit that changes state:** `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1618-1639) calls `assertStateInvariants(nextState)` before committing, and a failure becomes a `VALIDATION_ERROR` envelope with `reason: 'INVARIANT_VIOLATION'` (no harness fault). This is the strongest live gate for agent actions.
- **Engine ticks:** `src/farmbench/engine/tick.ts#runTick` always runs `assertSummaryInvariants` (109) and runs the full hub only when `options.validate` is true (116-118). `src/farmbench/engine/facade.ts#endPhase` sets `validate` true only on a Night-close tick or when `validateAlways` is set (329-346; `lat.md/simulation.md` line 23).
- **Persisted reads:** `src/farmbench/persistence/snapshot-storage.ts` (354), `run-store.ts` (1054) and `run-manifest.ts` (114) re-run the hub on read.
- `applyEffects` also asserts the hub after applying an ordered effect list (`src/farmbench/engine/effects.ts` 105-117).

## What works

`src/farmbench/engine/state/invariants.ts#assertStateInvariants` (127-240) is a real composition root, and its sweep covers a lot:

- `assertLedger` (1232-1271) re-validates every posting, the journal/account reconciliation and cash equality.
- `assertNonNegative` (1524-1657) checks, as non-negative safe integers: land market/mortgage values, finance debt/term loans/property tax/operating line/negative-cash and insolvency counters, inventory `valueCents`, machinery resale/purchase, structure resale, livestock head/value/feed reserve, apiary value/population, obligation amounts, ledger account totals, scheduled due days and amounts, work-order `createdTick`, and field acres (fractional by design).
- `assertFinance` (1274-1329), `assertMarket` (1696-1857), `assertWorkOrders` (904-1063), `assertStorageAssignments` (810-901), `assertCropStands` (1066-1230) and the per-domain validators add bounds.
- The hub is fail-fast and never repairs: a bad value rejects the whole tool result rather than partially committing.

## What is broken or missing

### M1 (Medium) — the integer sweep exempts every mass/volume inventory quantity

`src/farmbench/engine/state/invariants.ts#isFractionalInventoryUnit` (1514-1521) returns true for every `CANONICAL_UNITS.mass` unit, every volume unit and `t`. `assertNonNegative` collects those labels (1558-1567) and applies the weaker predicate `!Number.isFinite(value) || value < 0` instead of `!Number.isSafeInteger(value) || value < 0` (1641-1645).

Consequences:
- `97.97 kg`, `9.7 cwt`, `0.045 t` and `0.0001 L` lots pass the hub.
- The docs disagree about the contract: `lat.md/invariants.md` line 15 advertises "non-negative safe-integer sweeps", while `lat.md/crop-operations.md` lines 108 and 119 say continuous mass may be fractional. Both cannot be the guarantee.
- The same exemption makes the fractional sale dead end (H2 in [04-money-postings.md](04-money-postings.md)) invisible to the hub: the lot is valid state but cannot be sold.

### M5 (Medium) — the per-tick summary tier checks almost nothing

`assertSummaryInvariants` (`invariants.ts` 243-273) checks `schemaVersion`, ledger cash equals `finance.cashCents`, `cashCents` is a safe integer, and that `clock.yearIndex`, `clock.ticks`, `finance.debtCents` and `finance.operatingLineCents` are non-negative safe integers. It does not inspect inventory, lot values, obligations, term loans or any other money field. A day-phase engine mutation (not a tool call) to one of those fields is not caught until the Night close. Tool-driven mutations are still fully checked by the dispatcher, so this is a gap for engine/tick writers, not for the agent's own calls.

### L5 (Low) — forward-contract quantities are finite, not safe integers

`assertMarket` requires `priceCentsPerUnit` and `settlementCents` to be safe integers, but `quantity`, `deliveredQuantity` and `shortfallQuantity` only finite/non-negative (`invariants.ts` 1787-1851). A fractional contract quantity can therefore enter settlement math while its money fields are integer-constrained.

### M6 (Medium, cross-ref) — `programsState.funds` values are finite non-negative numbers, not safe integers

`src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` 2009-2022; details in [04-money-postings.md](04-money-postings.md).

## Fix

1. Settle the continuous-mass contract and encode it once: either add every continuous unit to a documented `fractionalLabels` exemption with a bounded decimal grid (for example at most 3 decimals for kg and exact scaled integers internally), or require integers and round at the writers. Update `lat.md/invariants.md` to state exactly which units are exempt.
2. Add inventory `quantity` (unit-aware) and `valueCents`, plus `finance.debtCents`/obligations, to `assertSummaryInvariants` so a day-phase tick cannot hold an unsafe value for three phases.
3. Require contract `quantity`/`deliveredQuantity`/`shortfallQuantity` to be safe integers (or unit-aware continuous like inventory).
4. Validate `programsState.funds` by typed key.
