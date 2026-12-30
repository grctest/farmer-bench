# 07 — Profit

Stage goal: a fixed-seed 365-day year should reward contracts timed to bloom and punish
misaligned rentals, so timing is economically consequential.

## What the engine actually pays

1. **Crop yield benefit (consequential).** Pollination coverage is computed in
   `agronomy.ts` (~line 1323/1437) from `effectiveHives(state.apiary, rentedColonyIds)` plus
   `rentedHivesForField(...)`. The crop's `pollinationFactor` is applied only while the stand is
   at `flowering`:
   `pollinationFactor = 1 + 0.15 * sensitivity * (2 * coverage * forage - 1)`
   (`bees.ts:757`), clamped to `[1 - 0.15*s, 1 + 0.15*s]`.
   - With full coverage and good forage, pumpkin (`sensitivity 1`) yields **+15%**;
   - with no hives on a flowering crop, it falls to **−15%**.
   So a hive timed onto the field during bloom is worth up to a 30% swing in pollinated yield.
2. **Contract cash (currently $0).** Every accepted contract binds a farm field →
   `direction: 'internal'` → `nightPayableCents = 0`. The `feeCentsPerHive` and
   `settlementCents` are recorded for accounting/calibration but no cash is credited or debited.
3. **Honey opportunity cost.** While a colony is rented (inside the contract window), its
   nectar flow is suppressed (`nectarFlow: ... && !rentedColonyIds.has(...)` in the apiary
   update, `bees.ts:~1405`). Renting a colony out costs honey production during that window.

## Fixed-seed probe results (`pollination-timing-probe`)

| Scenario | Window | Overlap | Settlement | Crop pollination effect | Cash change |
|---|---|---|---|---|---|
| Aligned, 1 acre, 1 hive (full coverage) | 92–112 | 15/15 days | delivery, 4,824 cents | +15% yield possible (sensitivity 1) | 0 |
| Misaligned: stand fails after acceptance | 92–112 | 20.25 recorded but stand failed | booking, 1,855 cents | 0 (stand failed; no bloom) | 0 |
| Day-1 projection accepted, bloom outside window | 182–254 | 0 | booking, 1,855 cents | no hive coverage at bloom (−15% if crop survives) | 0 |

Timing is therefore economically consequential through **crop yield**, not through contract
cash: the aligned case both records a `delivery` and places the colonies on the field during
actual bloom, which is what drives `pollinationFactor`; the misaligned case records booking and
gives no pollination coverage at bloom.

## What works

- The harvest path (`pollinationFactor`) reads the same `rentedHivesForField` and
  `activePollinationContractColonyIds` reservation used at settlement, so a timed contract does
  move yield.
- The settlement and coverage formulas are deterministic and driven from persisted state, with
  no caller-supplied economics.

## What is broken or missing

- **No pollination cash income for an apiary-focused play.** The persona "running this
  honey-focused apiary and turning a profit" cannot earn contract cash because the paid
  `rent-out` leg is unreachable (see 03/05). The profit is indirect (crop yield) and the apiary
  pays the honey-opportunity cost of renting hives.
- **Profit is not realizable without running a pollinated crop.** The persona is told not to
  run crops for sale; but the only payoff from timed pollination contracts is the crop yield
  factor on the farm's own field, which requires growing the pollinated crop. A honey-only
  apiary with no pollination-dependent crop has no offers at all (only the nectar-season
  fallback, which is `observationOnly` once the season starts).
- **Coverage scaling punishes small apiaries.** `coverage = fulfilled / requiredHives`; a
  40-acre pumpkin field needs 40 hives (`requiredHivesPerAcre` 1), so a 1–3 hive apiary settles
  at the booking floor even when perfectly timed.

## Fixes

- Make the paid `rent-out` path reachable so a honey-focused apiary can earn contract cash.
- Consider a minimum coverage threshold or report the "fee ceiling vs booked hives" clearly so a
  small apiary knows it will settle at the booking floor.
- Expose the expected pollination yield delta and hive opportunity cost in `manage_bees offers`
  so the agent can compare renting vs honey production.

## Evidence

- `source-verified`: `bees.ts#pollinationFactor`, `agronomy.ts` effective-hive wiring,
  `bees.ts` rented-colony nectar suppression, `bees.ts` settlement.
- `runtime-probed`: aligned vs misaligned settlement rows above.
