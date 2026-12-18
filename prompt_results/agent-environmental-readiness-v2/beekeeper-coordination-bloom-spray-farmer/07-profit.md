# Stage 7 - Profit

Evidence: source-verified unless labelled. **No fixed-seed 365-day run was
executed**, so the profit verdict is an assessment of wired economics, not a
measured outcome.

## What is real

- Apiary income and costs settle in the ledger: hive purchase (`25,000c`,
  `src/farmbench/catalog/data/apiary/apiary.json` line 10), honey harvest creates
  a graded lot with value and labour cost
  (`src/farmbench/tools/livestock/registry-apiary-harvest.ts` lines 240-439),
  honey sells at the livestock product price (`500c/lb`,
  `src/farmbench/catalog/data/products/livestock.json` lines 20-35), and
  pollination contracts post deposits, settlements and fee docks
  (`src/farmbench/engine/bees.ts` lines 1695-1950).
- Coordination is a real economic lever: an uncoordinated bloom spray with hives
  adjacent costs 12 standing per exposed colony, a 25% pollination fee dock and
  up to 12% crop yield; notifying costs nothing today
  (`src/farmbench/engine/sprayer-hygiene.ts` lines 771-801).
- Standing feeds spray pricing (`pricedSprayStandingMultiplier`) and community
  terms, so repeated fallout is not a one-off.

## What is wrong with the economics

- **Coordination is free, so there is no trade-off.** The optimal policy is
  "always notify" (zero cost, strictly dominates), not a decision. Pricing the
  notice would create the intended choice (Medium M2).
- **The "coordinate then spray" path is blocked.** Under the only reachable
  strict label policy, a hive owner cannot spray a flowering field at all, so the
  intended profit trade-off (pay for a bloom spray, coordinate to reduce the
  damage) is unreachable; the only legal option is not to spray (High H1).
- **The yield loss cannot be managed.** `beeHazardYieldFactor` is a flat 0.88, so
  product choice, timing and coordination do not change the crop-side loss
  (Medium M1).
- **Exposure is diffuse.** Every colony is effectively adjacent to every spray,
  and the per-phase roll quadruples the daily exposure rate, so hive damage is
  both unavoidable and noisier than the catalog implies (Medium N1, N2).
- **The honey-grade counterfactual is synthetic.** The lifecycle-driver entry for
  this prompt (`src/farmbench/runner/lifecycle-drivers-environmental.ts` lines
  967-974) uses the `honey_grade` lens, which sets `honeyGrade` directly on the
  apiary (lines 95-111) rather than driving it through spray, health or
  coordination. It prices a NAV difference but cannot be cited as evidence that
  this loop moves grade.

## Fixed-seed assessment

- The committed scripted-year baseline is unprofitable for its scripted driver
  on seeds 1-3 (`docs/reference/scripted-year-baseline.json`, committed-artifact:
  `profitCents` -23,045,970 / -27,508,202 / -16,597,981), but it is not an apiary
  run and says nothing directly about this lens.
- Statically, the apiary can be profitable only if pollination contract revenue
  and honey sales exceed hive cost (25,000c/hive), feed, treatments, chores and
  extraction labour. The components are wired; the annual balance is not
  established without a run.

## Verdict

**Consequential but not yet a coordination economy.** The damage, standing and
fee channels are real; the decision is trivial (free notice) and the bloom-spray
option is gated off, so a fixed-seed year would mostly measure "did the agent
avoid spraying near hives", not "did the agent coordinate well".
