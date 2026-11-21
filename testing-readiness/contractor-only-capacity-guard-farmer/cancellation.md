# Cancellation

**Verdict: PARTIAL.** The penalty is charged once and the booking is removed (freeing capacity), but the settled rate (25%) contradicts the documented engine penalty (15%), and the rejection path reports an already-full week as the next available one.

## Design intent

`lat.md/machinery-labor.md#Contractor capacity` states that `cancellationPenaltyCents` "charges late cancellation" and cites a booking-penalty contract ([[lat.md/machinery-labor.md#Contractor capacity]]). The same doc, via `lat.md/engine-support.md#Engine support utilities#Commerce and friction`, prices custom work through the contractor helpers. The tool description at `src/farmbench/tools/registry/machinery.ts:1298` promises "the documented 25% cancellation term".

## Source trace

- `src/farmbench/engine/contractor-capacity.ts:71` — `CONTRACTOR_CANCELLATION_PCT = 0.15`; `cancellationPenaltyCents` `:343` computes `rateCents * crewDays * 0.15`; the alias `contractorCancellationPenaltyCents` `:357`. `bookContractor` `:265` stores this 15% amount in `ContractorBooking.cancellationPenaltyCents` (`:296`).
- `src/farmbench/engine/task-assignments.ts:148` — `CONTRACTOR_SPEC_CANCELLATION_PCT = 0.25`; `contractorSpecPenaltyCents` `:476` computes `lockedCostCents * 0.25`.
- `src/farmbench/tools/registry/machinery.ts:937-951` rejects any caller `cancellationPct` other than 0.25; `:1058-1060` returns the 25% spec penalty in the booking result; `:1298` `cancel_contractor_booking` computes the penalty with `contractorSpecPenaltyCents` (`:~1330`) and posts a balanced `contractor_expense`/`cash` entry, removes the `state.scheduled` item, and returns `cancellationPct: 0.25`.
- `src/farmbench/engine/finance/obligations-night.ts:47` treats `contractor_booking` as a payable, so a live booking appears in the obligations wall; cancelling removes it.
- `bookContractor`'s failure branch `src/farmbench/engine/contractor-capacity.ts:303-316` builds `remainingByWeek` from **raw** `contractorWeekQuote` calls without the `bookedCrewDays`/`contractorScore` context used on the success branch.

## Observed (seed 1)

| Probe | Result |
|---|---|
| Book `combine_harvest` day 220, 20 ac | `lockedCostCents: 14720`, `crewDays: 2`, `cancellationPct: 0.25`, `cancellationPenaltyCents: 3680`; no cash movement on book. |
| `cancel_contractor_booking({bookingId})` | `OK`, `penaltyCents: **3680**`, `cancellationPct: 0.25`, cash delta exactly **−3,680c**; scheduled booking count 1 → 0. Single balanced debit, no double charge. |
| Engine-helper comparison | `cancellationPenaltyCents(14720, 2)` would return `4,416c` at 15% (the unused documented path); the **tool** uses `contractorSpecPenaltyCents(14720) = 3,680c`. The 15% value computed inside `bookContractor` is discarded by the tool. |
| Second same-week booking attempt | `CONTRACTOR_UNAVAILABLE`, `nextAvailableWeek: **31**` — week index 31 is the week just booked and now full; a third attempt also reports 31. |
| Rebook after cancellation (fresh args, day 221) | `OK`, `bookingId: CONTRACTOR-combine_harvest-221-1` — booking slot freed. |
| Booking id after cancel+rebook | Old id removed, new id unique; the v2 N1 collision defect is fixed in the current tree (`src/farmbench/tools/registry/machinery.ts:1007-1015`). |

A `LIMIT_REACHED` seen in one probe was the dispatcher's documented three-identical-failing-call lock (`src/farmbench/runner/dispatcher.ts:1029-1041`), a probe artifact, not a cancellation defect.

## Relevance to agent-readiness-v2

`agent-readiness-v2/custom-hire-operator-farmer/findings-and-fixes.md#High` **F17** ("two competing cancellation constants: tool 25%, engine/doc 15%") is still present and is reproduced here with current numbers (3,680c vs a 15%-based value). `agent-readiness-v2/custom-hire-operator-farmer/stage-3-booking.md` **N1** (positional booking id collision) is now **FIXED** in this tree. The v2 "cancellation frees capacity" claim is confirmed, with the added caveat that the advertised next-available week is wrong.

## Assessment

- **Guarded:** single charge, real ledger posting, booking removal, capacity restoration, unique ids.
- **Unguarded / partial:** conflicting published constants and a `nextAvailableWeek` computed without the agent's own booked days, which can send the agent to a week it cannot use.
