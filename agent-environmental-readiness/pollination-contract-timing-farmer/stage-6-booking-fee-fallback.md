# Stage 6 — Booking-fee fallback

The fallback is real and correctly applied: `POLLINATION_BOOKING_FEE_SHARE = 0.25` pays a quarter of the contracted fee when no field delivery is recorded, and that branch is unit-tested. Its flaw is conceptual — it fires on "no briefed field/live colony", not on "rental window missed actual flowering" — so misalignment that the persona cares about is not what triggers it.

## What works

- `POLLINATION_BOOKING_FEE_SHARE = 0.25` is declared at `src/farmbench/engine/bees.ts:229` with the comment "Share of the contract fee retained when no field pollination was delivered" (`:228`). It has exactly one production use: the zero-delivery branch of settlement (`:994-998`), computing `feeCentsPerHive × colonyIds.length × 0.25`.
- With the catalog fee of 5000 cents/hive (`src/farmbench/catalog/data/apiary/apiary.json:9`), a two-hive undelivered contract pays 2,500 cents — verified by `tests/unit/engine/bees.test.ts:647-706`, which asserts `settled.finance.cashCents === initial.cashCents + 2_500` (`:703`) and that the contract carries `status: 'settled'`, `pollinationDelivered: false`, and the `booking fee only: no field pollination delivery recorded` note (`:697-702`).
- The fallback is not a no-op: it runs through the same safe-integer guard and the same `cash`/`livestock_sales` ledger posting as full settlement (`bees.ts:999-1050`).
- A colony that is dead at settlement also produces the fallback: the test's `B-002` has `population: 0`, `healthPct: 0` and is excluded from `deliveredColonyIds` (`bees.ts:982-987`). [[lat.md/livestock#Apiary]]

## What is broken or missing for an AI agent

- **The fallback is not a misalignment penalty.** It fires when `fulfilledColonies === 0` (`bees.ts:992`), which is true for an unbriefed hive, a dead hive, or a field without a sensitive `cropStand` — but *false* for a perfectly timed contract on a non-flowering stand (stage 4/5). So a rental that misses bloom by every day of the window still pays full fee, while a correctly timed rental whose agent forgot the `plan_move` seam collapses to 25%.
- **The share is uncalibrated.** `0.25` appears with no derivation, no catalog source, and no sensitivity analysis; the apiary catalog itself is `"estimate"/"low"` (`apiary.json:32`). There is no evidence that 25% is the economically correct retention for a missed bloom.
- **No partial/full gradient.** Settlement is binary: either every delivered colony earns full fee or none do (`bees.ts:991-998`). There is no per-colony or per-day proration for partial bloom overlap, so an agent cannot be "mostly right" and see a graded outcome.
- **No agent-facing warning before settlement.** `apiaryAlerts` (`bees.ts:512-592`) has no "no delivery seam / no bloom overlap" alert; the first signal the agent gets is the settlement note after the window closes, too late to correct.

## How to fix

- Redefine the fallback around alignment: pay full fee only for colonies whose briefed field had `stage === 'flowering'` inside the window; pay the booking share for every colony whose window had no bloom overlap. This makes the 25% a genuine misalignment penalty rather than a briefing-penalty.
- Move `POLLINATION_BOOKING_FEE_SHARE` into the calibrated apiary catalog (`calibrated-livestock.ts#CALIBRATED_APIARY`, re-exported by `bees.ts`) with documented provenance, and publish a sensitivity check. [[lat.md/livestock#Apiary]]
- Add a graded settlement option (e.g. full × `bloomOverlapDays / expectedBloomDays`, floored at the booking share) and expose `expectedSettlementCents` in the offer/observation before acceptance.
- Add a mid-window alert (`enablingTool: 'manage_bees'`, arguments for `plan_move`/`reposition`) when a contracted colony has no seam or the target stand is not forecast to flower in the remaining window. [[lat.md/tools#Observations]]

## Evidence

Source-verified: `bees.ts:228-229,964-1020,1032-1050,512-592`; `apiary.json:9,32`; `tests/unit/engine/bees.test.ts:647-706`.
