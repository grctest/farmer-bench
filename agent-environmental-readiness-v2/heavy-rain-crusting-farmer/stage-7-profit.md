# Stage 7 — Profit

**Design intent.** The prompt asks whether a fixed-seed 365-day year rewards avoiding or replanting crusting, or whether emergence loss is cosmetic. `lat.md/scoring.md#NAV and outcomes` defines the dual-basis score; `lat.md/environmental-systems.md#Environmental readiness integration` claims environmental quality is priced into NAV.

**Exposed / reachable / functional**

- The crust penalty reaches **cash and NAV indirectly but really**: reduced cumulative quality → lower harvested yield (`agronomy.ts:1190-1233`) → smaller sale lots and cash (`lat.md/crops.md#Yield and harvest`); replant posts second seed/labor cost through the scheduler ledger.
- `environmentalQualityBreakdown` (`src/farmbench/engine/scoring.ts:270-368`) is folded into NAV at `:438`, and `get_nav_breakdown` / `buildObservation` expose it (`observability.ts:512`, `observe.ts:1322-1323`, `registry/observe.ts:247`). Standing and soil N/P/K are priced; crust directly changes neither, only through yield and spend.
- Seeds 2 and 3 of the scripted reference year are profitable (`docs/reference/scripted-year-baseline.json:26-42`), so a crust-avoidance strategy *can* be demonstrated on a fixed seed other than the prompt's example.

**Broken / missing for an AI agent**

- The prompt's example `--seed 1` is **unprofitable** in the published scripted year (`docs/reference/scripted-year-baseline.json:16-21`, `profitCents: -470673, profitable: false`), and the scripted driver does not make a crust/replant decision, so no committed year shows the crust edge paying.
- `ENVIRONMENTAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`) covers structure condition, soil fertility, compaction/stone, standing and honey grade — **no crusting/replant lens** — so the paired `environmental_steward`/`environmental_neglect` drivers (`lifecycle-drivers.ts:186-194`, `:570-580`) cannot prove a crust strategy changes the score.
- No profiled counterfactual isolates "avoid crust" vs "replant crust" NAV for the same seed.

**Fix.** Add a `crust_replant` lens/counterfactual to `ENVIRONMENTAL_LENSES` and a scripted crust-avoid/replant pair in the scenario library with a published NAV delta; document a profitable fixed seed for the lens.
