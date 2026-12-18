# Stage 3 — The acceptance helper

**Question:** does `processorDeliveryAcceptance` have any live caller, or is the advertised helper unwired?

**Short answer:** it is **live**, with two real call sites, and its verdict is enforced (not advisory). The suspicion is false for this helper. There *is* a different, dead acceptance helper beside it.

## The helper

`src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` (`livestock-processing.ts:964-1026`) returns:

```
{ accepted, priceMultiplier, reasons, nextSlotDay, grade }
```

It checks clinical sickness, quarantine, withdrawal, the welfare floor (`DELIVERY_WELFARE_FLOOR` = `WELFARE_MINIMUM_STANDARD` = 50), under/overweight bounds, a past slot day, and — when all four are supplied — `bookedHead + requestedHead > dailyCapacityHead`.

## Live callers (verified by grep, then read)

| Caller | File | Enforced? |
|---|---|---|
| `send_to_processing` | `src/farmbench/tools/registry/markets.ts:1750-1777` | Yes — `if (!deliveryAcceptance.accepted)` returns `DELIVERY_REJECTED` **before** head or value is removed (removal is at `markets.ts:1871`) |
| `manage_livestock action=processor_delivery` | `src/farmbench/tools/livestock/registry-livestock-depth.ts:676-691` | Yes — returns `DELIVERY_REJECTED` before mutation |

So the advertised helper is wired into both processing outlets. It is not dead code.

## Caveats that weaken it in practice

1. **Most reasons are pre-empted by the sale gate.** Both outlets call `livestockSaleGate` first (`markets.ts:1533-1565`; `registry-livestock-depth.ts:528-559`), which already blocks quarantine, withdrawal and clinical sickness. The acceptance reasons for those are redundant.
2. **The capacity branch never fires in the live callers.**
   - In `send_to_processing`, the slot planner runs *before* acceptance (`markets.ts:1587-1615`) and already guarantees `headCount <= dailyCapacityHead - usedToday`. `bookedHead` falls back to the same legacy usage for the default processor (`livestock-processing.ts:192-219`), so `bookedHead + requestedHead > dailyCapacityHead` cannot be true when acceptance is reached.
   - In `processor_delivery`, `requestedHead`/`bookedHead`/`dailyCapacityHead` are simply not passed (`registry-livestock-depth.ts:676-684`), so the branch is skipped.
3. **Ordering.** In `send_to_processing`, a below-welfare herd with no slot returns `NO_DELIVERY_SLOT` rather than the more informative `DELIVERY_REJECTED`.
4. **`priceMultiplier` is reported but not applied by `send_to_processing`.** It is published as `welfareMultiplier` (`markets.ts:1999`), while the applied welfare term is inside `transportPayoutMultiplier` (`markets.ts:1806-1833`). The two agree except for the (always-zero-when-accepted) weight penalty, but the field name overstates which number priced the sale.

## The dead sibling

`src/farmbench/engine/livestock-depth.ts#processorDeliveryAccepted` (`livestock-depth.ts:393-411`) is a second, unrelated acceptance function taking `(deliveredKg, minKg, maxKg, scc, sccLimit)`. It has no callers: it is only re-exported from `src/farmbench/engine/livestock.ts:788-804`, and `src/farmbench/engine/livestock-tick.ts:2-5` explicitly records it as believed-unused dead code. It is not invoked by any processing outlet.

## Verdict

**Pass for the advertised helper** — live and enforced. **Fail for hygiene** — a second dead acceptance authority with a confusingly similar name remains exported, and the helper's capacity branch is unreachable in the live paths.
