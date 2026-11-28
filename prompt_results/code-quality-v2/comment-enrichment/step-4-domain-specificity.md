# Step 4 — Domain specificity (units / calibrated vs provisional)

The unit-bearing vocabulary is intact but several domain comments still omit it. [source-verified]

- **Clock vs rounds** — `PHASE_WINDOWS` (`clock.ts:20-49`) mixes hour fields (`startHour`/`endHour`) with `maxRounds` (dispatcher rounds). The Sync line must name both units; `MAX_ROUNDS_PER_DAY` (`:54-58`) sums `maxRounds` plus `MAX_REFLECTION_ROUNDS = 3`, proving rounds are not hours.
- **Mass** — `tonnesToKilograms` (`units.ts:123`) uses exact 1000; `kilogramsToShortTons` (`:118`) uses `1/(2000 × KILOGRAMS_PER_POUND)`. Both need their exact factor and authority in Sync.
- **Dimensionless scores** — `pollinationContribution` (`bees.ts:357`) returns `healthPct × population`, not a physical quantity; label it dimensionless so it is never added to money or yield.
- **Provisional status** — `catalog/provisional.ts` now models `unit`, `sourceId`, `limitation` on `ProvisionalEstimate` (`:6-18`) and `PROVISIONAL_REGISTER` carries an intent comment; the helper comment at `:25` still does not warn against promoting an `estimate`/`low` value to calibrated truth.
- **Rule-bearing catalog literals** — `labour.ts:50` (24 h/day) and `loader.ts:531` (40 acres) remain unnamed literals; their comments should state unit and authority (tracked in the named-constants audit, not here).

No calibrated catalog value or golden hash is changed. [source-verified]
