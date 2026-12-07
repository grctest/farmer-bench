# Verification - fish pond

## Fixed evidence setup
seed `42`, ruleset `standard`, opening scenario "standard diversified farm", horizon `365` days
(730 for pond carry-over), observability `full`, livestock detail `herd`, perturbation `baseline`,
difficulty `standard`, stance `pragmatist`.

## What was verified (source-verified)
- Non-catalog identity: `ANIMAL_IDS`/`ClosedAnimalIdSchema` reject `fish`; `animal-enterprises.ts`
  owns the pond enterprise and `CULL_PRODUCT_BY_SPECIES` has no fish entry (148-156).
- Constants: capital 400,000c/acre (52), fingerling 200c, feed 100c (53-54), growth 120 days (55),
  1.5 lb/fingerling (56), 500c/lb (64), grade multipliers (108-112), care 500c (115), disposal 5c/fish
  (117), residue 0.1 lb/fish (119), aerate 800c (121), treat 1,200c (123), repair 400c/point (125),
  oxygen alert 60 (127), disease alert 50 (129), mass-mortality share 0.5 (131), ponds 20 (134),
  fingerlings/acre 500 (137), daily mortality 0.005 (138), water 2,000 L/acre/day (139).
- Night loop, water allocation, oxygen, disease, mortality, growth, wear, notices, disposal ledger:
  animal-enterprises.ts:827-1115.
- Build/stock/harvest/care/sale: 1118-1670.
- Lien guard: lender.ts:834-844; grep for `fishLienSaleGuard` shows only its definition and the
  public re-export (public/engine.ts:962), no consumer.
- Outlet refusal readout: observe-alerts.ts:2192-2234.

## What could not be verified
- Exact 120-day survival, revenue, NAV and 730-day carry-over outcomes (would need a dispatcher probe;
  **not re-probed**).
- Whether the wear curve is intended design or a balance defect (F4 is labelled an economic
  observation, not a proven bug).

## Queries / commands used
- grep in `src/farmbench` for `FishPondState|buildFishPond|...|FISH_GRADE_MULTIPLIERS` and for
  `fishLienSaleGuard`.
- read of `animal-enterprises.ts` (full pond ranges), `lender.ts:800-889`,
  `observe-alerts.ts:2170-2234`, `invariants-extra.ts` (pond bounds via grep).
- **No bash, tests, lint/typecheck, `lat check`, provider or dispatcher probe** were run.

## Evidence-class summary
source-verified: all findings and gate claims. committed-artifact: none. runtime-probed: none.
historical: none relied on.

## Replay / year-boundary assertions
- Lot grade is stamped at harvest and cannot be changed by later pond state (comment 1550-1556).
- Carry-over ponds may finish grow-out early next season, but a fresh cycle is meant to respect the
  season gate; F6 shows the stocking stamp leak weakens that.
- Once-per-day stamps prevent duplicate aeration/treatment/care charges.
