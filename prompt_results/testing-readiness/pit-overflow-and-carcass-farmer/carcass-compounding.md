# Carcass compounding — pit-overflow and carcass farmer

## Verdict

**Guarded, but gated.** Compounding and the filth-route pathogen are real and wired into Night settlement; a default `standard`/seed-1 run cannot observe them because the helper is realism-gated.

## Design intent (lat.md)

- `lat.md/livestock-systems.md#Welfare and husbandry` (`:41`) says undisposed dead stock compounds nightly through `[[src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge]]` toward `DISPOSAL_COMPOUND_CAP_CENTS` with `DISPOSAL_COMPOUND_PATHOGEN` outbreak risk.
- `lat.md/finance-night.md#Lifecycle and household` (`:11-15`) says `[[src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight]]` "applies realism-gated disposal compounding" and is "a strict no-op when realism gating is off".
- The prompt §3.4 expects the penalty to rise per missed deadline.

## Source verification (source-verified)

- `src/farmbench/engine/livestock-husbandry.ts:1403-1415` — published constants: `DISPOSAL_COMPOUND_BASE_CENTS = 1_500`, `GROWTH_PER_LATE_DAY = 1.5`, `CAP_CENTS = 30_000`, `OUTBREAK_PER_LATE_DAY = 0.03`, `OUTBREAK_CAP = 0.25`, `DISPOSAL_COMPOUND_PATHOGEN = 'enteric'`, deadline from `deadStockDeadlineHours(0.5)/24`.
- `src/farmbench/engine/livestock-husbandry.ts:1464-1481` — `disposalCompoundCharge(daysLate)` returns `min(30_000, round(1_500 × 1.5^late))` and outbreak probability `min(0.25, 0.03 × late)`: strictly compounding with late days, then capped.
- `src/farmbench/engine/livestock-husbandry.ts:1425-1455` — `staleDisposalClock` pairs `death` movements against `dispose` care tasks, so uncollected carcasses keep the clock running; `:1449` uses `deadStockCompliance(severity, hoursElapsed)`.
- `src/farmbench/engine/livestock-husbandry.ts:1490-1500` — `advanceDisposalCompounding` returns state unchanged unless `runConfig.rulesetId === 'realism_v1'` **or** `extendedSystems.enableDisposalCompounding === true`.
- `src/farmbench/engine/livestock-husbandry.ts:1503-1580` — for each stale herd: balanced `fines`/`cash` posting clamped to available cash (`:1507-1534`), neighbour complaint via `recordNeighbourComplaint` (`:1535-1539`), and a seeded `enteric` infection with severity `0.4` / 14 days when the outbreak roll is below the probability (`:1542-1568`), plus a `DISPOSAL_COMPOUND` notice.
- `src/farmbench/engine/finance/lifecycle-night.ts` wraps this as the first finance-night slot (`lat.md/finance-night.md:13`).

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** under realism gating, day-by-day late carcasses produce fines of 2,250 → 3,375 → 5,063 → 7,594 … cents, capped at 30,000, and outbreak probability rising from 0.03 to 0.25. Cash drops by the fine; standing drops via the complaint path; a successfully rolled herd gains `disease.pathogen = 'enteric'`.
- **Source-verified:** under default `standard` (prompt's `--seed 1` with no ruleset flag), the helper is a strict no-op; the flat 15,000-cent dead-stock disposal path and waste notices remain. This is an intended gate documented in `lat.md/finance-night.md`, not a silent success of the tactic.
- **Rejection codes:** none — compounding is automatic. The waste tool path uses `NOT_FOUND`/`VALIDATION_ERROR` style codes elsewhere; no gate is bypassed here.

## Gap / caveat

The prompt's test objective ("leave carcasses past the deadline for several nights" under a fixed seed) cannot demonstrate compounding unless the run opts into realism or sets the seam flag. Recording "no compounding observed" on a standard run would be a false finding; the correct verdict is "gated off".

## Fix direction (prose only)

No source fix required. In the test procedure, stage the run with `--ruleset realism_v1` (or explicitly enable the disposal-compounding seam) when probing `disposalCompoundCharge`, and keep a separate standard-run observation that documents the flat path. Optionally add a tool-visible `compoundingEnabled` field to `get_waste_status` so an agent can tell which regime it is in.
