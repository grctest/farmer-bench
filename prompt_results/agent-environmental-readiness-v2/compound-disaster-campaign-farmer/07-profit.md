# Stage 7 - Profit

Lens: does the stacked campaign make a 365-day year consequential and reward
correct response, or is it cosmetic? Evidence **source-verified** and
**committed-artifact**; no runtime probe.

## Assessment

- The campaign is economically material. The retainer is 250,000 cents
  (2,500 dollars) once (`events.ts` line ~681), while one unmitigated incident
  posts 8,000-45,000 cents per missed deadline, multiplied by the compound
  factor (`emergency-response.ts` lines ~688-690), and flood asset exposure
  charges every Night an incident stays open (`events.ts` lines ~1203-1224).
  Playbook actions cost 600-4,000 cents each, so responding is far cheaper than
  ignoring - the incentive is real, not cosmetic.
- Correct response is rewarded through containment: each completed action cuts
  the unmitigated loss by up to 75%
  (`1 - containment * 0.75`), and late actions cost 1.5x.
- But the decision information is compromised: the compound factor is
  first-active in settlement (`compoundLossFactor`), duplicated inconsistently
  in observation, capped at 1 for `high` hazards before amplification, and the
  raw step severity never reaches any loss caller. The replant decision can
  also charge for nothing (N6).
- The arming path is the weakest link in a profitable plan: a past start day
  burns the retainer (H1), a late start can schedule steps past the season
  (N2), and the documented run-config path currently throws (N1).
- No fixed-seed 365-day run was executed. The committed reference year is
  unprofitable on its seeds (`docs/reference/scripted-year-baseline.json`:
  seed 1 opens at 35,110,638 cents NAV and ends at 12,064,668, profit
  -23,045,970; **committed-artifact**). The `compound_disaster_year` driver band
  is a provisional 0.3-3 terminal-NAV ratio
  (`lifecycle-drivers.ts` lines ~405-409) and that driver never responds to
  incidents or replants (N7), so it does not measure the edge either way.

## Assessment of the edge

Surviving a stacked campaign is a real strategy: losses dominate costs, and
containment plus asset protection are priced. The edge is currently
under-measured and partly mis-signalled - fix the shared compound read, the
pre-compound cap, the arming validation and the replant gates, then a fixed-seed
paired run (responded vs ignored) would be meaningful. Until such a run exists,
the profitability claim is **unverified**.
