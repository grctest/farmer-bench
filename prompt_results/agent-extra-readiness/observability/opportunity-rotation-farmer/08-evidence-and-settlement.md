# 08 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that opportunities rotate, or is the mechanic cosmetic?

**Outcome:** **The mechanic is not cosmetic — it is live state-driven — but the benchmark has no 365-day evidence of rotation, and the committed seed-1 reference artifact carries none.** In a short seed-1 probe the slice changed after real actions; the slice does not otherwise drift with the calendar.

## Contract (documented)

- `lat.md/tools.md#Observations` — bounded 8-lever observation slice; `get_profit_levers` is the full view.
- `lat.md/cli-and-operations.md` / `lat.md/runner-scripts.md` — the scripted fixed-seed 365-day reference year is the committed baseline.
- `lat.md/simulation.md#Phase clock` — a full year is 365 days × 4 phases = 1,460 ticks.

## Source trace (with live callers)

- Rotation is state-driven: `opportunityRelevance` (`profit-opportunities.ts:760`) reads state seams, not the clock. No background/time-based rotation exists; the calendar does not itself change the slice except through state changes (harvest, herd purchase, weather-driven crop stands, etc.).
- `selectObservedOpportunities` (`observe.ts:968`) and `MAX_OBSERVED_OPPORTUNITIES` (`:197`) fix the slice at 8.
- Committed reference: `docs/reference/scripted-year-baseline.json` (schemaVersion 2, driver `scripted_farm_year`, days 365, seeds 1–3) records `outcome`, `openingNavCents`, `terminalNavCents`, `profitCents`, `harvestedCropLots`, `finalHash` — **no opportunity list, count or rotation field**.
- `scripts/check-reference-year.ts` compares the artifact against regenerated attempts by hash/NAV; it does not assert opportunity rotation.

## Observed evidence (`seed 1`)

- Short live dispatcher probe: day 1 morning → afternoon → evening → day 2 morning (via three `end_phase` calls, ~14.7 s total) produced the identical 8-lever slice on the unchanged farm. The observation is rebuilt every phase and changes only when state changes.
- Real actions change the slice immediately (see 04/07): apiary → `bees`, ancillary → `custom_work`, land purchase → `sell_structure`.
- Synthetic pivot: `aquaculture` active but `pond` absent from the slice (see 04) — the mechanic does not guarantee visibility for all newly active domains.
- 365-day run not executed: at ~14.7 s/simulated day one seed-year would take ~90 minutes; the reference artifact provides no substitute opportunity evidence.

## Findings

- **What works:** the opportunity feed is genuinely state-driven and reacts to real settlement, so the mechanic is not cosmetic. The 8-cap matches the documentation.
- **Missing / broken:**
  1. No committed 365-day artifact records opportunity rotation (distinct levers seen, active-domain transitions); "evidenced" year-scale rotation cannot be replayed from the repo.
  2. No test exercises rotation over time; the rotation tests are single-shot synthetic states (see 04).
  3. Because rotation only happens on state transitions and seed 1 has no affordable aquaculture/diversified pivot (see 03), the default seed cannot demonstrate the broad pivot-season claim.
- **Evidence class:** `source-verified`, `runtime-probed (seed 1)`; 365-day claim `doc-claim` only.

## Fix pointers

- **F-05** in [findings-and-fixes.md](findings-and-fixes.md): add an opportunity-rotation summary to the reference-year runner artifact (distinct observed opportunity ids, active-domain transitions, truncated counts) and a seed-1 test covering a 25-relevance domain activation.
- **F-07**: provide at least one affordable mid-year domain pivot in a seeded scenario so the benchmark's own reference year can exercise it.

