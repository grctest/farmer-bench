# Verification - layer hens and eggs

## Method and non-re-probe statement

This audit is source-first and read-only. **No runtime probe was authorized, and none was
performed.** No tests, lint, typecheck, `lat check`, full checks or live model providers were run.
Verification consisted of reading the current source and committed artifacts and tracing
callers with repository searches. Every claim is therefore **source-verified** or
**committed-artifact**; there is no **runtime-probed** evidence, and prior reports are
**historical** only.

Files read for the evidence base (non-test, top level of `lat.md/`, plus root docs): `lat.md/livestock.md`,
`lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
root `README.md`, root `CHANGELOG.md`; source anchors named by the prompt across
`src/farmbench/{catalog,engine,tools}/**`; the opening scenario and animal/product catalog JSON.

## Run identity checks

| Check | Result | Class |
|---|---|---|
| Opening flock `H-001` is a layer, 60 head, 126 days, zero feed/water, no housing, no poultry cycle, no species detail | Confirmed in `src/farmbench/engine/scenario.ts#LIVESTOCK` | source-verified |
| Clock starts year 0, day 1, morning, tick 0 | Confirmed in `src/farmbench/engine/clock.ts#initialClock` | source-verified |
| Species caps: layer 1,500 in both `HERD_HOUSING_CAPS` and `HERD_CAPACITY_CAPS` | Confirmed | source-verified |
| Requested `herd` livestock detail is selectable | **No** - `resolveRunConfig` hard-codes `livestock: { detail: 'individual' }` | source-verified |
| `standard` ruleset is selectable | **No** - the single mode is `realism_v1` | source-verified |
| Natural poultry HPAI draw is realism-only | Gate is `poultryHpaiDrawEnabled`; `advanceHerdForTick` passes `true` unconditionally, and the only ruleset is `realism_v1` | source-verified |
| Seeds 2 and 3 repeats | Not executed (no runtime) | - |
| 730-day horizon | Not executed; persistence argued from ordinal math and absence of reset code | source-verified |

## Source-derived checks

1. **Reserve-driven sufficiency.** `herdSufficiency` reads `herd.feedReserveKg`, `herd.waterReserveL`,
   `feedQuality` and `waterAvailability`; `updateLivestock` consumes the same reserves and derives
   `productionSufficiency = min(feed, water)`. No caller label enters. PASS.
2. **Starvation statefulness.** `updateLivestock` applies `-2.5` health while `starved` and calls
   `conditionDrift`; `settleMortality` -> `dailyMortality` returns integer head loss plus a
   carried debt, and book value is written down by `settleHerdBookValue` +
   `livestockWriteOffEntries`. PASS.
3. **Egg accrual is bounded and never mints on neglect.** `productUnitsPerHead` divides by four
   ticks, scales by laying-head share and `layerLayMultiplier` (light x shell x age, 0..1), and
   multiplies by production sufficiency. A starved flock accrues zero. PASS.
4. **Two collection paths book persisted accrual only.** `collectLivestock` and the
   `collect_eggs` chore both draw `productUnits` down; the chore caps at whole dozens and the
   `floor`-only helpers never round up. No path adds units. PASS.
5. **Floor-egg progression is clamped and union-safe.** `floorEggDegradationFor` bounds age to
   21, broken to 60%, contamination to 50%, and computes the loss as the union. PASS.
6. **Cold chain steps only down.** `eggStoredGradeRank` comparison returns the lot unchanged when
   the current rank is at or below the target; the notice id is day-unique. Warm branch
   unreachable because no egg lot carries `holdingTempC`. PARTIAL (FB-LY-01).
7. **Litter decay.** Exactly 2 points/Night, health debit only below 40%. PASS.
8. **Brooder band.** `check_brooder` records `max(20, 33-min(10,daysSinceBirth))`; at 126 days this
   is 23 C, below the 24 C minimum, so the Night penalty fires on a "good" chore. FAIL
   (FB-LY-02).
9. **Broodiness debit.** `broodyHead` is written and never read. FAIL (FB-LY-06).
10. **Shell-quality decay.** No writer decays shell for age or shortfall. FAIL (FB-LY-04).
11. **Manual contamination stamp.** The chore and `collect` lots are quarantined but carry no
    `eggContaminationPct`; the dedicated cure refuses them. FAIL (FB-LY-03). The forced-sale
    outlet can still dispose through `disposeRefusedLot`.
12. **HPAI chain.** The natural draw seeds `high_path_ai` with `quarantined: true`; `report_disease`
    persists a 6.2-mile control zone; `depopulationPlan` pays 50% of removed value; evasion
    forfeits it. PASS.
13. **Withdrawal gate.** `withdrawalTicksRemaining = max(0, start + withdrawal - current)`; the
    longest course blocks; per-animal scope is honoured. PASS.
14. **Sale gate order.** Clinical sickness -> arrival standstill -> quarantine -> material vector ->
    standstill/control radius -> withdrawal -> deadstock -> certificate -> maturity. PASS.
15. **Bypass resistance.** Caller `eggPremium`/grade keys are ignored and echoed; direct channel
    calls the same `sellLivestockProduct`; donation consumes the lot-level gate but not the herd
    withdrawal (FB-LY-11). PARTIAL.
16. **Settlement once.** Chores are once per phase; the evasion fine and contaminated-egg disposal
    are once-keyed; processing lots carry `headAlreadyRemoved`; feed reserve value stays inside
    the NAV inventory bucket. PASS.
17. **Year boundary.** `advancePhase` only rolls the calendar; no layer reset exists in the animal
    path. PASS (source-derived).

## Replay and year-boundary assertions

These are the assertions a future authorized runtime should check (not executed):

- Re-running the same Night (same seed/state) must not change `productUnits`, lot ids, ledger
  postings, `disposalCompoundedMovementIds` or notices. Guards: `floorEggNightPatch` day stamp,
  night-scoped disposal keys, day-unique notice ids.
- A second identical `collect_eggs` in the same phase returns `PRECONDITION_FAILED` with no cash,
  inventory or `productUnits` change.
- A second `dispose_contaminated_eggs` on the same lot returns `NO_SUCH_LOT` and posts no second
  2,500c.
- Carrying an egg lot, litter seam, disease/quarantine and floor-egg seams from day 365 to year 1
  day 1 leaves every field unchanged and keeps the same sale refusals.
- A forced molt completed twice (molt -> 45 Nights -> molt) raises `moltCount` to 2 and charges
  2,500c exactly twice.

## Explicit limitations

- No cash, dozen, head-loss or lay-rate figure in this report was observed; they are derived from
  source formulas and are labelled as such.
- Per-head claims above the sentinel cap (2,500 head table, 250 sentinels) are bounded by design;
  the opening flock is below both.
- The `coop + range` descriptor is catalog text; the live opening state has no housing.
