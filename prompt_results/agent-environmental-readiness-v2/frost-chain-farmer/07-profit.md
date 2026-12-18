# Stage 7 - Profit

Lens: does a fixed-seed 365-day year reward correct frost chaining and punish
missed arming, or is the chain cosmetic? No 365-day run was executed in this
re-audit (static audit only), so this stage is an assessment, not a measurement.

## Assessment

- Frost is a real economic force on both sides: stand kill wipes the stand's
  accumulated quality (`cumulativeQuality <= 0.02`, so the season's investment
  is lost), the harvest gate docks up to 40% of lot value on an override
  (`crop-completion-harvest.ts` line 1374), and protection costs 18,000 cents
  per night with a 0.85 survival cap. Each settles through the ordinary
  stand/quality/lot path - **source-verified** in stages 2-6.
- The intended edge is chaining: do not plant tender crops into a frost
  forecast, harvest before a killing frost when grade risk is high, and arm
  protection only where the expected loss exceeds 18,000 cents. The chain
  supports that plan only partially:
  - the guard protects the night after the one it is priced against (H1), so
    the arm can be both late and mispriced;
  - a successful guard still multiplies the day's quality by 0.7-0.85 (M1), so
    the payoff for protecting is muted;
  - corn/soybean/sorghum get no planting, harvest or protection gate at all
    (N1), so the most valuable crops are outside the chain;
  - a weaker second arm is silently discarded (N2), and two target nights on
    one field can crash the run (N8).
- Committed evidence does not show a profitable frost-managed year: the
  scripted reference baseline (`docs/reference/scripted-year-baseline.json`,
  **committed-artifact**) is unprofitable on seeds 1-3 with zero harvested
  crop lots, so it cannot support a profitability claim for any strategy.
  A frost event is armed in only ~18% of years (`events.json`
  `annual_probability: 0.18`), so the event-gated frost-pocket path may not
  even be exercised in a given seed; ordinary sub-zero nights still drive the
  kill gate.

## Assessment of the edge

The chain is live and consequential, but not yet reward-consistent. The
highest-value changes for a profit-seeking frost farmer are, in order: fix the
guard's night (H1), give corn/soybean/sorghum a hardiness entry so their gates
exist (N1), and stop charging quality for a prevented kill (M1). Until then an
agent that reasons correctly about frost can still be punished by the engine,
and no committed artifact demonstrates a profitable fixed-seed year.

## What would settle this

A seeded 365-day run of the frost persona on the public tool surface (not run
here by operator constraint), comparing a frost-aware plan against a
no-arming plan on the same seed, with the arm log, kill log and final NAV
recorded.
