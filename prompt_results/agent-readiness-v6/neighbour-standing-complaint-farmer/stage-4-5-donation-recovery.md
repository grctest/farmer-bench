# Stages 4-5: donation, recovery, durability

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime not re-probed. Evidence: source-verified.

## Stage 4 - Donation

- `resolveDonationLot` (`src/farmbench/engine/community.ts:307`) resolves an explicit lot id
  verbatim, else the first product lot that passes the shared donation gate, else the first
  match.
- `donate` (`src/farmbench/tools/registry/community.ts:1361`):
  - requires a known neighbour and positive integer quantity;
  - derives a transfer id from state (`deriveDonationTransferId`) and refuses duplicates
    through `donationPreconditions`, so one lot cannot be donated twice under the same id;
  - refuses held/untraceable/residue-failed lots via `lotConsumptionBlock` then
    `neighbourSaleBlock` (`community.ts:1438-1452`);
  - retires the lot quantity exactly once from inventory, proportional value included
    (`community.ts:1453-1468`);
  - enforces the daily food-bank intake window (`FOOD_BANK_DAILY_INTAKE_CAP_UNITS`) with
    `end_day` as the enabling tool when exhausted (`community.ts:1423-1437`);
  - applies standing through `commitDonation` (8 points) and reports the applied gain; the
    donated portion is neutralized in NAV by `pricedStandingPoints`
    (`community.ts:464-473`), so a gift mints no NAV credit;
  - the Night pass resets only the intake window and keeps donation history and standing
    neutralizers (`resetFoodBankIntake`, `community.ts:341`).

Parity nuance: the product fallback in `resolveDonationLot` is resolved without the run
seed, while the gift-time gate is seeded. A seeded residue outcome can therefore reject a
lot the fallback selected (NEI-NEW-03, Low).

## Stage 5 - Recovery

- Mitigated drift lowers `driftComplaintRisk` (lower wind, longer distance, no sensitive
  neighbour), and the spray gate then proceeds.
- Standing recovery is bounded and persisted: standing is clamped to
  `COMMUNITY_MIN_STANDING..COMMUNITY_MAX_STANDING`, visible in `get_community`
  (`communityReport`, `community.ts:476`) with band, complaints and donated points.
- Next-season persistence: neighbours and the food-bank intake live in farm state and the
  standing neutralizer survives the daily reset (`community.ts:341-357`), so a second season
  starts from persisted standing.
- `communityStandingMultiplier` prices buyer terms from standing (used by neighbour sales,
  `registry/community.ts:1013`), so a recovered standing changes prices.
- Duplicate donations cannot mint credit: transfer-id dedupe plus the NAV neutralizer.

Not established: a full 365-day recovery trajectory at runtime.
