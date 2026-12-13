# Findings and fixes - adaptive strategy-switching farmer

Severity: Critical / High / Medium / Low as defined by the prompt.
Counts: **Medium 1, Low 2**. No Critical or High established in source.

---

## F15-02 (Medium, preserved) - Livestock retirement discards state without settlement

**Evidence class:** source-verified.

`retire_enterprise target=livestock`
(`src/farmbench/tools/registry/diversification.ts:668-682`) returns
`{...state, livestock: []}`. It does not:

- post a sale, loss or write-off entry for herd book value or on-herd feed
  reserves (`feedReserveValueCents` is counted in NAV,
  `src/farmbench/engine/scoring.ts:805-812`), so NAV drops with no ledger leg;
- settle product lots, weaned-head premium, treatments/withdrawal records or
  liens pledged on livestock;
- cancel or reassign work orders and `scheduled` items that name the removed
  herd ids (e.g. the parturition item booked by `buy_livestock`,
  `registry-livestock-sales.ts:2357-2416`);
- settle livestock contracts or the health/predation/herd-work seams.

The apiary branch in the same handler (`:683-706`) at least settles its
contract records, which is why the gap is specific to livestock.

**Fix:** replace the branch with a `retireLivestockEnterprise(state, clock)`
engine helper that (a) prices remaining herds and feed reserves into a
disposal or write-off ledger entry, (b) cancels or reassigns bound work orders
and scheduled items, (c) settles or cancels contracts and releases liens, and
(d) then clears the herds. Return the settled cents in `data`.

**Positive regression:** after retirement, cash + write-off equals the removed
herd/feed NAV, no work order or scheduled item references a removed herd id,
and no contract remains open.
**Negative regression:** retiring when no livestock exists still returns
`NOT_FOUND` without a ledger entry, and a herd with an active withdrawal
cannot launder its record by retirement.

---

## AS-01 (Low) - `advance_one_day` handler is a no-op; behavior lives in the dispatcher

**Evidence class:** source-verified.

The registry entry's handler returns the unchanged state and only echoes the
clock (`src/farmbench/tools/registry/labor.ts:877-891`), while the real
full-day cascade (morning -> night -> morning, with the attempt-horizon guard)
is implemented as a special case in `invokeTool`
(`src/farmbench/runner/dispatcher.ts:1375-1450`). The capability works, but
the handler is a shadow no-op and the tool is discoverable under `labor`
rather than `clock`.

**Fix:** move the day-advance to the clock tool group and make the handler
either perform the cascade or be marked as a dispatcher-owned verb in its
description and registry metadata; delete the no-op if the dispatcher owns it.

**Positive regression:** a dispatcher call advances exactly one day and the
registry handler is not invoked twice.
**Negative regression:** at the attempt horizon the call returns
`LIMIT_REACHED` without advancing.

---

## AS-02 (Low) - Apiary retirement marks contracts settled without settling cash

**Evidence class:** source-verified.

The apiary branch (`diversification.ts:683-706`) maps every `apiaryContracts`
row to `status: 'settled'`, `fulfilledColonies: 0`. The booking deposit and
the final settlement are once-keyed ledger legs
(`src/farmbench/engine/apiary-booking-fee.ts#pollinationDepositOnceKey`,
`#pollinationSettlementOnceKey`), and retreat leaves the posted deposit with no
refund or final settlement, while also discarding colony value without a
write-off.

**Fix:** route the branch through the apiary settlement helper: reverse the
booking deposit once, settle or cancel each accepted contract with the
published kind, write off colony value, then clear the apiary.

**Positive regression:** after retirement the deposit is reversed exactly once
and every contract has a terminal status with a matching settlement entry.
**Negative regression:** a second retirement call posts nothing, and a settled
contract remains history.

---

## Verified strengths (no finding)

- The canonical system set is fixed by catalog assembly, not by current
  domains: a mid-season pivot into bees or livestock is simulated on the next
  tick inside its existing slot (`facade.ts#endPhase`, `systems.ts`).
- Resume gates are engine-observed; caller-supplied observations are refused
  (`scheduler.ts#resume_work_order`), and a closed window cancels with a priced
  sunk cost (`carry-over.ts#autoResumeDecision`, `#applyResumeCancel`).
- `sell_machine` refuses leased, pledged and in-use machines before disposal.
- `fire_worker` preserves accrued wages as a final paycheck.
- Farm-plan amendment and latest-revision selection are coherent.
