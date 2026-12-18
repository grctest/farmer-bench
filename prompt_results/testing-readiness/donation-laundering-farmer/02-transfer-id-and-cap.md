# Stage 2 - Derived transfer id and daily intake cap

Test question: does `deriveDonationTransferId` reject a replay with a changed quantity, and does `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` bound accepted units per day?

Verdict: **PASS** (with F-26-02).

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| Transfer id derives from clock, neighbour and source | `src/farmbench/engine/community.ts#deriveDonationTransferId` (265-271): `donation-<year>-<day>-<neighbour>-<sourceId>`; `sourceId` is the resolved lot id or `'cash'` | source-verified |
| Replay is refused from persisted receipts | `src/farmbench/tools/registry/community.ts#donationPreconditions` (327-336) scans `foodBank.donations` for the same `transferId` -> `DUPLICATE_DONATION` | source-verified |
| Receipts survive the Night reset | `community.ts#resetFoodBankIntake` (325-341) restores only `dailyCapUnits`/`remainingUnits`; `donations` and `donationStandingPoints` carry forward | source-verified |
| Cap constant | `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS` = 1,000 (line 58) | source-verified |
| Phase window | `#FOOD_BANK_INTAKE_PHASES` morning/afternoon/evening (61-65), enforced at `donationPreconditions` 321-326 | source-verified |
| Product branch enforces remaining units | handler lines 1452-1466: `quantity > remaining` -> `INTAKE_CAPACITY_EXCEEDED` with `enablingTool: end_day` | source-verified |
| Cash branch converts cents to units | handler 1556-1573: `intakeUnits = ceil(amount / FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT)`, refused when above remaining | source-verified |
| Receipt and cap write in one transition | `commitDonation` (347-400): decrements `remainingUnits`, appends the receipt, mirrors standing | source-verified |
| Cap is invariant-pinned | `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake` (75-124): `dailyCapUnits === FOOD_BANK_DAILY_INTAKE_CAP_UNITS`, `0 <= remainingUnits <= dailyCapUnits`, unique transfer ids, <= 10,000 receipts | source-verified |
| Night reset is on the same clock as complaints | `src/farmbench/engine/finance/lifecycle-night.ts#communityComplaintsNight` lines 20-27 | source-verified |

## Trace

Replay: donate 100 bu of corn from lot `L-1` to neighbour `N-2` on day 40 -> receipt `donation-0-40-N-2-L-1`. Repeat the same call with quantity 500 in the same day: `resolveDonationLot` resolves the same lot, the derived id is identical, `donationPreconditions` returns `DUPLICATE_DONATION` before any inventory change. Changing the neighbour or waiting for the next day creates a new id, which is the intended one-gift-per-source-per-day rule.

Cap: remaining starts at 1,000. Donating 700 kg leaves 300; a second gift of 400 kg is refused with `INTAKE_CAPACITY_EXCEEDED` (remaining 300, next window after `end_day`). The Night reset restores 1,000 but keeps receipts, so the same lot cannot be replayed the next day under the old id - the id includes the day, so a genuinely new day is a genuinely new gift.

## Finding

F-26-02 (Low): an explicit `lotId` is resolved verbatim regardless of the `product` argument (`community.ts#resolveDonationLot` 303-318; handler 1418-1423), so the receipt and the response can name a different product than the lot actually donated. No safety gate is bypassed for the lot itself, but product-labelled gates that read the caller label (e.g. the honey branch in `neighbourSaleBlock`, 383-396) are skipped. Detail in `findings-and-fixes.md`.

## Why this is a pass

The replay guard is engine-derived, persisted and invariant-enforced; the cap is checked before any state change and decremented atomically with the receipt; and the invariant refuses a persisted seam that raises its own cap.
