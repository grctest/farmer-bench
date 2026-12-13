# Stage 7 - Profit

**Contract:** does a fixed-seed 365-day year make the stacked campaign consequential and reward
correct response, or is it cosmetic?

**Result:** the campaign is mechanically consequential - it creates overlapping hazards, auto-opens incidents, posts unmitigated losses and charges for responses - but the committed reference lens is a machinery-condition proxy that never runs a campaign, and the scripted year is unprofitable on the reference seeds. No runtime probe was run.

## Source chain

- Fixed-seed year: `farmbench run --driver scripted_farm_year --seed 1` (`README.md:61-63`); the
  reference year is unprofitable on seeds 1-3 (`README.md:3`,
  `docs/reference/scripted-year-baseline.json`).
- Campaign costs: retainer `DISASTER_CAMPAIGN_ARMING_COST_CENTS = 250_000`
  (`src/farmbench/engine/events.ts:687`); playbook action costs
  (`src/farmbench/engine/emergency-response.ts:40-157`); late actions at 1.5x
  (`emergency-response.ts:470-478`).
- Campaign losses: event losses through `eventLossCents` with magnitude and compound factor
  (`src/farmbench/engine/events-breadth.ts:128-155`), fire field/crew loss
  (`events.ts:1097-1108`), and incident Night losses
  (`emergency-response.ts:643-731`).
- Yield effects: hail swath and lodging, flood soil water, wind damage, and stand replant
  (0.85 quality and population) flow through agronomy and harvest.
- Reference lens: `machineLens('compound-disaster-campaign-farmer', 'machine condition + crop yield',
  SOUND, WORN, ['recovered', 'compound-damage'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:883-889`),
  with `SOUND = { condition: 95, resaleValueCents: 500_000 }` and
  `WORN = { condition: 25, resaleValueCents: 150_000 }` (`lifecycle-drivers-environmental.ts:771-772`).

## What works

- Responding is economically directional: containing an incident cuts its per-deadline loss by 75% (`emergency-response.ts:686-688`), and replanting trades seed and cash for restored stand.
- Ignoring is punished: incidents escalate and post recurring losses with the compound factor.
- Overlapping hazards amplify losses (1.25x at two, 1.5x at three, 2x at four or more), so a stacked campaign costs more than independent events of the same magnitude.

## What is broken or missing

1. **F-08 (new) - the reference lens never runs a campaign.** It patches the first machine's condition and resale value (95/500k vs 25/150k) and leaves the campaign, events, incidents and crops untouched; the seam is named "machine condition + crop yield" but only the machine changes, and the spec is not marked `proxy: true`. The committed artifact records `deltaCents: 349952` for seed 3, the NAV of the resale-value difference.
2. **The campaign is off by default**, so a standard year never exercises the stacked path (F-02).
3. **No response-quality comparison.** Nothing pairs "follow the playbook" against "ignore" on a fixed seed to measure whether the response pays back the retainer.
4. **The retainer is charged before the agent knows the outcome**, and can be charged for an already-elapsed schedule (F-01).
5. **The reference year is unprofitable overall**, so a campaign-specific delta cannot be isolated from the baseline.

## Fix

- Replace the machine lens with a paired campaign lens: same seed and state, one arm arms the campaign and responds through the playbooks, one arm leaves it unarmed (or ignores incidents), and record yield, incident losses, action costs and NAV. Mark the current spec `proxy: true` until then.
- Arm the campaign by default for this persona so the lens and the run exercise the same path.

## Regression scenarios

- **Positive:** the paired lens shows the campaign arm's NAV delta attributable to the retainer, losses and response costs, and a contained-incident arm loses less than an ignored-incident arm on the same seed.
- **Negative:** with the campaign unarmed both arms hash identically and the delta is 0; a single hazard still yields compound factor 1.
