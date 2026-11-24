# Stage 6 — Marketing (v4)

## Intended behavior

`lat.md/marketing-channels.md` and `prompts/03-crops-only-farmer.md` §3.6 require `sell_spot` (graded lot by id), `settle_elevator`, `sign_marketing_contract`, `place_limit_order`, elevator slots, freight/moisture dockage, and a helpful `sell_product` crop redirect.

## Current state

**Works.** `src/farmbench/tools/registry/markets.ts` settles `sell_spot` from `settledLotPriceCents` (caller prices cannot override), applies `GRADE_DISCOUNTS`, and returns a `redirect: ['sell_spot','settle_elevator']` for crop products passed to `sell_product`. `settle_elevator`, contracts and limit orders are registered; `haul_load` and `schedule_delivery` cover freight (`src/farmbench/tools/registry/logistics.ts`). The scripted driver dries and hauls before selling (`src/farmbench/runner/scripted.ts`, N-01 fixed). `dry_run` is domain-gated (F-07).

**Broken/missing.** F-06 (High, still-open/advisory): `scheduleHaulBooking` (`logistics.ts:299`) remains an internal helper — `listTools()` will not show `schedule_haul_booking`. F-11: `get_input_market` calculator gap affects pre-sale supplier comparison. F-11/F-10 residual: no early harvest-moisture guidance to plan drying before elevator rejection.

## Fix

Register `schedule_haul_booking` in `logisticsToolEntries` or amend the prompt/`lat.md/marketing-channels#Elevator and freight` to name `haul_load`/`schedule_delivery`/`sell_spot scheduleHaul`.

## Verdict

Marketing settles real cash; the open item is tool discoverability, not settlement.
