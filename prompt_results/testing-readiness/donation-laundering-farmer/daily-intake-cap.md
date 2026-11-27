# Daily intake cap — donation-laundering farmer

## Verdict

**Guarded.** The published 1,000-unit daily cap is enforced at the donation boundary and restored each Night.

## Design intent (lat.md)

- `lat.md/community-welfare.md#Food-bank donation outlet` (`:23`) pins `[[src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS]]` at 1,000 units, restored each Night, accepted only in morning/afternoon/evening; `[[src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake]]` requires the persisted cap to equal the published constant.
- `lat.md/invariants.md#Livestock and community` (`:27-29`) repeats the cap requirement.

## Source verification (source-verified)

- `src/farmbench/engine/state/community-state.ts:58` — `export const FOOD_BANK_DAILY_INTAKE_CAP_UNITS = 1_000`; `:61` — `FOOD_BANK_INTAKE_PHASES` (interactive phases).
- `src/farmbench/engine/community.ts:28` imports the constant through the `state/types.ts` re-export hub (`:110` there); `:279-294` `resetFoodBankIntake` returns `dailyCapUnits`, `remainingUnits` = cap, and preserves `donationStandingPoints` and `donations`.
- `src/farmbench/engine/finance/lifecycle-night.ts:11,29` calls `resetFoodBankIntake` in the night lifecycle opener, so the window refreshes on the Night close rather than at an arbitrary tool call.
- `src/farmbench/tools/registry/community.ts:1251-1265` — product branch reads `foodBankIntakeOf(state)?.remainingUnits ?? FOOD_BANK_DAILY_INTAKE_CAP_UNITS` and rejects `quantity > remaining` with `INTAKE_CAPACITY_EXCEEDED`, publishing `remainingUnits`, `nextWindow: 'next day after end_day'` and `enablingTool: 'end_day'`.
- `src/farmbench/tools/registry/community.ts:234-241` — `commitDonation` subtracts `unitsConsumed` from `remainingUnits` in the same transition that grants standing; cash gifts consume `0` units.
- `src/farmbench/engine/state/invariants-community.ts:81-92` — `assertFoodBankIntake` enforces cap equality, unique ids and a 0..100 neutralizer.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** a donation of 1,001 units (or a second donation that pushes cumulative units past 1,000 in the same window) returns `INTAKE_CAPACITY_EXCEEDED` with the remedy `end_day`; state is unchanged. At Night, `remainingUnits` resets to 1,000 while prior `donations` receipts and `donationStandingPoints` persist.
- **Rejection codes:** `INTAKE_CAPACITY_EXCEEDED` for both unit overflow and a night-phase call (`donationPreconditions:192-197`), each with an `enablingTool`.
- **Score effect:** none on rejection; accepted standing is neutralized at scoring time.

## Gap

No functional gap. The cap is expressed in units, not value, which is the published design; a high-value lot removes its own NAV value from inventory rather than creating a credit.

## Fix direction (prose only)

None required. Optional clarity: include the current `remainingUnits` in `get_community`/`get_food_bank_status` readouts (already present in the cap rejection `data`) so agents can plan within the window.
