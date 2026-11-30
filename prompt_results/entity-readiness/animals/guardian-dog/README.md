# Guardian dog — agentic readiness (source-first re-audit, rerun3 2026-11-28)

**Overall verdict: Partially functional.** The buy→assign→walk→predation-reduction chain is live and the advertised registration path is now correct; remaining findings are a species-chore doc citation and two Low generic-model/redundancy notes. No saleable product exists. Economic viability is not verifiable.

- **Technical support:** the protective effect is source-verified; the advertised registration path is not (GD-01, High).
- **Economic viability:** not verifiable from source alone; no fixed-seed 365-day run was executed.

## Recorded context

- **Seed:** `rerun3-batch011-2026-11-28` (fixed, nominal). No fixed-seed public-dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped catalog (`animals.json`, `provisional.ts`, calibration registry); no live model provider.
- **Opening scenario:** empty farm; up to 4 dogs via `buy_livestock`; 4 phases/day, 365-day horizon.
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; **historical** for stale claims; no **runtime-probed** claims. No `bun test`/full check chain/live provider.

## Renewal (current source, 2026-11-30)

Verdict renewed against current source: **Partially functional**. 3 finding(s) remain open; 3 previously reported finding(s) are resolved. See `findings-and-fixes.md` for exact closing symbols.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Mostly functional (GD-03) |
| 2 Housing/siting | `stage-02-housing-siting.md` | Mostly functional (GD-03) |
| 3 Ration/nutrition | `stage-03-ration-nutrition.md` | Mostly functional (GD-04) |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | Mostly functional (GD-04) |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | Mostly functional |
| 6 Lifecycle (none by design) | `stage-06-lifecycle-none.md` | Fully functional |
| 7 Daily chores | `stage-07-daily-chores.md` | Mostly functional (GD-02) |
| 8 Products (none by design) | `stage-08-products-none.md` | Fully functional |
| 9 Sell/cull (N/A) | `stage-09-sell-cull.md` | Mostly functional |
| 10 Manure | `stage-10-manure.md` | Mostly functional |
| 11 Death/disposal | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit/predation seam | `stage-12-profit-repeatability.md` | Partially functional (GD-01, GD-05) |

Stage verdicts in the table above are historical; the renewal section and each stage's `## Renewal (current source)` paragraph carry current status (2026-11-30).


## Current finding status (renewed)

3 finding(s) remain open in current source: GD-02 (MEDIUM), GD-04 (LOW), GD-05 (LOW). 3 previously reported finding(s) are resolved. Exact closing symbols are in `findings-and-fixes.md`; source reads are in `verification.md`.

## Verified current (no finding)

- No saleable product, grade or receivable can be minted from a dog at source — no money-mint path.
- No growth curve, breeding window or ration entry for `guardian_dog`: fails safe rather than crashing.
- Yard siting is a persisted, consequential welfare/efficacy input (`livestock-welfare.ts`, `species-husbandry.ts#guardianWalkReduction`).

See `findings-and-fixes.md` and `verification.md`. No claim is `runtime-probed`.
