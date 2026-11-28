# Carcass compounding — pit-overflow and carcass farmer

## Verdict

**Guarded, but gated.** Compounding and the filth-route pathogen are real and wired into Night settlement; a default `standard`/seed-1 run cannot observe them.

## Design intent (lat.md)

`lat.md/livestock-systems.md` describes nightly compounding of undisposed dead stock toward `DISPOSAL_COMPOUND_CAP_CENTS` with `DISPOSAL_COMPOUND_PATHOGEN` outbreak risk; `lat.md/finance-night.md#Night settlement` documents the realism gate as a strict no-op when off. Prompt §3.4 expects the penalty to rise per missed deadline.

## Current-source verification

- **source-verified** `livestock-husbandry.ts:1403-1415` publishes base 1,500c, growth 1.5/day, cap 30,000c, outbreak 0.03/day capped 0.25, `DISPOSAL_COMPOUND_PATHOGEN = 'enteric'`.
- **runtime-probed** `disposalCompoundCharge(3)` → `{fineCents: 5063, outbreakProbability: 0.09}`; `DISPOSAL_COMPOUND_PATHOGEN` → `enteric`. The helper (`:1464-1481`) is strictly compounding (`min(30_000, round(1500 × 1.5^late))`), then capped.
- **source-verified** `staleDisposalClock:1425-1455` pairs `death` movements against `dispose` care tasks; `advanceDisposalCompounding:1490-1500` returns state unchanged unless `rulesetId === 'realism_v1'` or `enableDisposalCompounding === true`. `finance/lifecycle-night.ts:51` calls it in the Night opener.
- **source-verified** on each stale herd (`:1503-1580`): balanced `fines`/`cash` posting clamped to cash, neighbour complaint, seeded `enteric` disease (severity 0.4, 14 days) when the roll beats the probability, and a `DISPOSAL_COMPOUND` notice.

## Observed state changes / rejection codes / score effects

- **runtime-probed / source-verified:** under the gate, successive late days price 2,250 → 3,375 → 5,063 → 7,594 … cents, capped at 30,000; cash falls, standing drops via complaint, and a successful roll stamps `enteric` disease.
- **source-verified:** under default `standard`, the helper is a strict no-op — the flat 15,000-cent disposal path remains. This is a documented gate, not a silent success.
- **Rejection codes:** none; compounding is automatic. **Score effect:** cash/NAV down, standing down; no exception raised.

## Gap / caveat

The prompt's seed-only objective cannot demonstrate compounding. Recording "no compounding" on a standard run would be a false finding; the correct verdict is "gated off".

## Fix direction (prose only)

No source fix required. Stage the probe with `--ruleset realism_v1` (or enable the seam flag) and keep a separate standard-run observation. Optionally expose `compoundingEnabled` in `get_waste_status`.

**Evidence: source-verified + runtime-probed.**
