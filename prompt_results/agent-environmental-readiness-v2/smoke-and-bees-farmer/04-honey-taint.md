# 04 — Honey taint

## Scope

Does smoke affect `honeyGrade` or honey lots, or is taint absent from apiary
quality?

## What the design says

- `lat.md/livestock.md#Apiary#Winter ration and honey storage` — smoke taint is
  reduced by mitigation then raised by `smokeHoneyTaintRisk` when the smoke
  index meets the onset threshold, with a small health debit; storage quality
  feeds honey grading.
- `lat.md/environmental-systems.md#Night-bound inspection and advisory separation`
  — apiary smoke taint is graded by `smokeHoneyTaintRisk` into `honeyGrade`
  rather than a hold.
- `lat.md/enterprise-economics.md` — `honeyGrade` assigns A/B/C/processing;
  ≥25% smoke taint forces `processing`, price multipliers 1 / 0.9 / 0.72 / 0.4.

## What the code does (source-verified)

- `src/farmbench/engine/apiary-quality.ts#SMOKE_TAINT_ONSET_INDEX` is 55;
  `smokeHoneyTaintRisk(smokeIndex, days)` returns 0 at or below 55 and else
  `intensity * days * 4` capped at 100 (intensity = `(smoke - 55) / 45`).
- `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`
  runs every tick and adds `smokeHoneyTaintRisk(smokeIndex, 1 / 4)` to the
  persisted `entry.smokeTaintPct` when the index is ≥ 55, and debits health by
  `(smokeIndex - onset) * 0.01 / 4`. It also subtracts any
  `smokeTaintMitigationPct` before adding.
- `src/farmbench/engine/apiary-quality.ts#honeyGradeFromHiveState` and
  `#honeyGrade` map taint to grade: `> 0` → A becomes B; `> 8` → A/B become C;
  `>= 25` → `processing`; `priceMultiplier` 1 / 0.9 / 0.72 / 0.4.
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts` computes the lot
  grade from the persisted `entry.smokeTaintPct` at harvest (ignoring caller
  `smokeTaintPct`) and stamps it on the inventory lot; the colony's
  `smokeTaintPct` is **not** reduced or cleared by harvest.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesCleanStorage`
  is the mitigation lever: `manage_bees action=clean_storage` costs 1,200¢ and
  removes `SMOKE_TAINT_MITIGATION_PCT` (25 points) from the selected colony.
- `src/farmbench/engine/bees.ts#apiaryAlerts` raises a medium
  `apiary:smoke:{colony}` alert when taint is ≥ 55, but its `requires` text
  only says "cool, clean storage protects grade" and it carries no
  `enablingTool` naming `clean_storage`.

## Runtime probes (seed `1`)

- `smokeHoneyTaintRisk` per day / per quarter-tick:
  | smoke | 55 | 56 | 70 | 80 | 100 |
  |---|---|---|---|---|---|
  | days=1 | 0 | 0.1 | 1.3 | 2.2 | 4.0 |
  | days=0.25 | 0 | 0 | 0.3 | 0.6 | 1.0 |
- One-day apiary tick at day 150: `smokeTaintPct` stayed 0 up to smoke 55 and
  reached 2.4 at smoke 80 and 4.0 at smoke 100 (four ticks × 1/4-day steps).
- Off-season tick at day 300 with **zero honey in the hive** and 60 smoke:
  `smokeTaintPct` rose 20 → 22.4, grade `C` — taint accrues even with no honey
  present.
- Full-year live-smoke run: `smokeTaintPct` reached 100 by ~day 120 and stayed
  there; terminal grade `processing`, peak honey 3.87 kg. Clean-air control:
  taint 0, grade A/B, peak 6.03 kg.
- Dispatcher harvest of an injected 30 kg (66 lb) colony at different taints:
  | smokeTaintPct | lot grade | multiplier | valueCents |
  |---|---|---|---|
  | 0 | A | 1 | 33,000 |
  | 10 | C | 0.72 | 23,760 |
  | 30 | processing | 0.4 | 13,200 |
  | 60 | processing | 0.4 | 13,200 |
  Caller-supplied `smokeTaintPct` was echoed back in `ignoredArgs` and did not
  change the settled grade.

## What is working

- Smoke taint is genuinely modelled end-to-end: it is computed from the cached
  work-window smoke index, persisted on the colony, exposed in
  `get_apiary_quality` (`smokeTaintPct`), in `get_observation`
  (`smokeTaintPct` / `taintReadout`), and in `get_food_safety_status`, and it
  settles into the lot grade and cash value at harvest.
- There is a real mitigation lever (`manage_bees action=clean_storage`) with a
  ledger cost.
- The `smoke-and-bees-farmer` counterfactual lane exists and is priced on lot
  grade (A 100,000¢ vs processing 28,000¢; NAV delta +72,000¢ — probe 8).

## Findings

### T-01 [High] Smoke taint is a permanent, colony-level accumulator

- `settleApiaryWinterAndStorage` raises `smokeTaintPct` regardless of whether
  the hive holds honey (`honeyPresent` only gates `advanceHoneyStorage`).
- Harvest copies the taint into the lot and leaves the colony value
  untouched, so the next batch starts already tainted.
- With the uniform daily smoke draw (182/365 restricted days on seed `1`), a
  normal year reliably saturates taint to 100% (`processing`) by ~day 120, so
  every lot after that sells at 0.4× regardless of management.

**Fix:**
1. Only accrue taint while the colony actually holds honey:
   `if (smokeIndex >= smokeTaintOnsetIndex && colony.honeyKg > 0)`.
2. Track taint on the honey stock rather than permanently on the colony: either
   reduce `entry.smokeTaintPct` by the harvested fraction at harvest (or reset
   it when all honey is extracted in `registry-apiary-harvest.ts`), or store an
   explicit `honeyTaintPct` alongside `colony.honeyKg`.
3. Calibrate the smoke index so taint is escapable (see W-03).

### T-02 [Medium] `get_apiary_quality` omits the smoke driver and gates

It reports `smokeTaintPct` and a taint-discounted `honeyGrade` but not the
`smokeIndex` or work-window restriction that produced it, and not the
`forageGates` breakdown. An agent cannot explain a `processing` grade or
predict the next day's taint from the apiary readout alone.

**Fix:** add `smokeIndex`, `smokeRestrictIndex`, `workWindow` (spray/harvest),
`forageGates` and `smokeTaintOnsetIndex: SMOKE_TAINT_ONSET_INDEX` to the
`apiaryQuality` payload in
`src/farmbench/tools/registry/foundation.ts`.

### T-03 [Low] The taint alert does not name the mitigation action

`apiary:smoke:{colony}` in `src/farmbench/engine/bees.ts#apiaryAlerts` has a
`requires` string that mentions cool storage but no `enablingTool`, so the
enabling-tool integrity check cannot point the agent to
`manage_bees action=clean_storage` (which is the actual state-changing lever
that removes 25 points for 1,200¢).

**Fix:** add `enablingTool: 'manage_bees action=clean_storage'` and mention
the published 25-point mitigation in the message.

### T-04 [Low] Per-tick taint arithmetic vs per-day documentation

`settleApiaryWinterAndStorage` calls `smokeHoneyTaintRisk(smokeIndex, 1 / 4)`
each tick; four ticks reproduce one day's risk but rounding is applied four
times (e.g. smoke 80 gives 4 × 0.6 = 2.4, while the one-day function gives
2.2). Storage age itself advances only on the Night pass
(`advanceDay: night && honeyPresent`), not per tick.

**Fix:** apply smoke taint once per Night with `smokeHoneyTaintRisk(smokeIndex, 1)`
so the day semantics and rounding match the published risk function, and keep
the health debit on the same Night step.

## Status

- Evidence classes: `doc-derived`, `source-verified`, `runtime-probed`
- Outcome: taint **works** (present, graded, priced), but its accumulation model
  is **over-punitive and permanent**, which defeats smoke-aware planning.
