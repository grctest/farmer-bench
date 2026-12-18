# Stage 4 - Condition baseline

**Question:** `fullConditionValueCents` and `USED_MACHINE_CONDITION` - does the used baseline stay stable as hours accrue?

**Status: works.** The full-condition basis is stamped once and is not re-derived from the drifting resale value.

## What the docs promise

`lat.md/machinery-labor.md#Machinery wear` states each machine carries a stable `fullConditionValueCents` basis and that resale and repair quotes scale from that basis, not from current resale, so repairing a low-condition machine cannot compound NAV. `lat.md/scoring.md#Single-authority valuation adjustments` requires one authority per write.

## What the code does (live chain)

- `src/farmbench/engine/machinery.ts#fullConditionValueCents` (`machinery.ts:501-503`) -> `assetFullConditionValueCents` (`machinery.ts:492-498`): return the stamped `fullConditionValueCents` (or `fullResaleValueCents`), else derive `resaleValueCents*100/condition`.
- Opening: `src/farmbench/engine/scenario.ts#buildStartingState` divides the catalog anchor by its stamped condition and passes it through `withRecomputedResale` (`scenario.ts:590-618`), with an invariant that the basis equals the anchor and resale never exceeds it (`scenario.ts:622-640`).
- Purchase: `src/farmbench/tools/registry/machinery.ts` stamps `fullConditionBasisCents = used ? equipment.purchase_price_cents : costCents` (`machinery.ts:1162-1174`).
- Every condition write: `withRecomputedResale` (`machinery.ts:561-574`) reads the basis and writes `fullConditionValueCents: fullCondition` plus a rescaled `resaleValueCents`.
- `USED_MACHINE_CONDITION = 58` (`machinery.ts:654`) is only the arrival condition of a used listing; the used path sets condition 58 and 2,000 engine hours (`machinery.ts:1169-1170`).

## What works

- Hours accrue through `applyMachineWear` (`machinery.ts:265-295`) while the basis is carried unchanged: resale falls through condition and hours factors, never by re-deriving the basis from the lower resale. This is the anti-compounding design the docs claim.
- The opening-fleet invariant (`scenario.ts:622-640`) fails closed if the basis drifts from the catalog anchor.
- A probe confirms the basis is stable across a repair: `utility_tractor_75` had `fullConditionValueCents` 2,769,231 before repair and resale moved 337,500 -> 441,346 from condition alone (P2).

## What is broken or missing for an AI agent

1. **Legacy fallback can freeze a drifted basis.** For an unstamped machine `assetFullConditionValueCents` divides current resale by current condition; the first `withRecomputedResale` then stamps that derived number permanently. A save from before the basis existed inherits whatever drift its resale had.
2. **Used machines inherit the new-machine basis.** `equipment.purchase_price_cents` is the new price (`machinery.ts:1162-1164`) while the used price is 52.5% of it. A used unit is therefore valued on the condition axis at 100% of new, before the hours/haircut factors - a generous basis that still collapses to about 22% of new after hours and haircut.
3. **No invariant ties resale to basis and condition.** `src/farmbench/engine/state/invariants.ts:1568-1577` only bounds resale non-negative; a stale or bypassed resale write is not caught (see the varied-opening bypass in stage 5).

## Fixes

- Backfill `fullConditionValueCents` at load/migration in `src/farmbench/engine/state/opening-scenarios.ts`/the persisted-state parser instead of deriving it lazily from resale.
- Record the provenance of the basis (`catalog-anchor`, `purchase`, `legacy-derived`) on `MachineState` so an audit can tell them apart.
- Add an invariant that `resaleValueCents === realisticResaleValueCents(machine, machine.condition, basis)` within a documented tolerance, so any condition write that bypasses `withRecomputedResale` fails at the state gate.

## Evidence

| Claim | Evidence |
|---|---|
| Basis stable on write | source-verified: `machinery.ts:561-574` |
| Opening basis | source-verified: `scenario.ts:590-640` |
| Used arrival | source-verified: `machinery.ts:654,1162-1174` |
| Basis preserved by repair | runtime-probed P2 |
| No consistency invariant | source-verified: `state/invariants.ts:1568-1577` |
