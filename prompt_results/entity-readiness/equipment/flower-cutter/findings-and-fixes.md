# Findings and fixes — flower cutter

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## FC-04 (Medium) Economics are not evidenced

- Evidence class: committed-artifact / arithmetic.
- Exact symbols: catalog provenance `estimate/low`
  (`equipment.json:768-771`); hand-cut labour
  (`scheduler/capacity.ts:180-186`).
- Re-verified: `equipment.json:768-771` (provenance estimate/low) and
  `scheduler/capacity.ts:180-186` (crew 4, 12 h/acre, 48000¢/acre) still
  match (source-verified).
- Why it matters: no calibrated bunch value exists to compare against 850000¢
  purchase, 12 h/acre crew wages, fuel, service and lay-up. Profitability is
  unknown.
- Exact fix: calibrate a bunch-value basis per grade and add a fixed-seed
  benchmark season.
- Positive regression: a seeded season with the cutter shows positive net
  value at a fair bloom window.
- Negative regression: a rain-hit season shows negative net value.

## FC-01 (Low) Display-name drift

- Evidence class: source-verified.
- Exact symbol: `equipment.json:750` ("Flower cutting bar and bunching
  wagon").
- Re-verified: `equipment.json:750` still reads "Flower cutting bar and
  bunching wagon" (source-verified).
- Why it matters: the prompt/entity doc says "Flower cutting implement"; the
  catalog name differs, which misleads discovery.
- Exact fix: align the doc with the catalog name, or rename the catalog row.
- Positive regression: doc and catalog agree.
- Negative regression: a name-based lookup misses the entry.

## FC-02 (Low) Stale "FC-01 remains High" caveat

- Evidence class: source-verified.
- Exact symbols: `scheduler/work-orders.ts:93` (`cut_flowers` in
  `WORK_ORDER_OPERATIONS`), `scheduler/index.ts:258`
  (`cut_flowers → flower_cutter`), `scheduler/capacity.ts:180` (crew/hours).
- Re-verified: `scheduler/work-orders.ts:93`, `scheduler/index.ts:258` and
  the `flower_cutter` specialty at `workforce.ts:34` (minSkill 0.6) are all
  live (source-verified).
- Why it matters: the caveat claims the cut is not schedulable or specialized,
  which current source contradicts.
- Exact fix: remove the caveat from the prompt/plan notes.
- Positive regression: a `cut_flowers` order can be created and qualified.
- Negative regression: the note would be correct only if the operation were
  absent.

## FC-03 (Low) Cutter has no fuel tank of its own

- Evidence class: source-verified.
- Exact symbols: `equipment.json:759`, `:773`
  (`fuel_l_per_hour: null`, `fuel_capacity_l: null`); the row is
  `mount: tractor` (`:753`).
- Re-verified: `equipment.json:753` (`mount: tractor`), `:759`
  (`fuel_l_per_hour: null`), `:773` (`fuel_capacity_l: null`)
  (source-verified).
- Why it matters: diesel is debited from the tractor, not the cutter; the
  prompt's "diesel and engine hours" for the cutter are indirect.
- Exact fix: document the tractor-burns-fuel rule, or give the cutter a tank
  if it is meant to be self-powered.
- Positive regression: the tractor tank drains on a cut.
- Negative regression: the cutter row has no independent tank.

## No High or Critical finding (original pass)

The catalog entry exists with exact scope, the no-combine gate is enforced,
and the crew/specialty/scheduler paths are live. The prompt's Critical-absence
premise is stale, not a current defect.

Enhancement note: this holds for the original findings only. The enhancement
pass below adds two High findings (NEW-01, NEW-02) in the per-cut labour and
zoned-cut paths.

## New findings (enhancement pass)

## NEW-01 (High) Flower-cut labour posting key is not field-unique

- Evidence class: source-verified.
- Exact symbols: `flowerCutPostingKey` (`engine/labor.ts:210-216`) builds
  `${cropId}:${yearIndex}:${cut}`; `postFlowerCutLabour` returns the existing
  posting unchanged (`labor.ts:243-245`); caller
  `applyFlowerHarvestCompletion` (`engine/crop-completion.ts:1518-1529`,
  `:1605-1626`).
- Why it matters: `cut` is the per-stand counter (`cutsThisYear + 1`), so a
  second flower field cutting the same crop at the same cut number in the
  same year reuses the first field's posting. No worker hours, fatigue or
  wage accrual are posted for the second cut, and `bookedHoursFactor` /
  `valueCentsPerUnit` are computed from the first field's acres and booked
  hours. The wage bill is skipped while the lot is still booked
  (economically exploitable, hidden state).
- Fix: include the field (or zone) in the key, e.g.
  `flowerCutPostingKey(cropId, yearIndex, cut, fieldId)`, so each field-cut
  has exactly one posting.
- Positive regression: two `cut_flowers` fields each cut #1 in one year ->
  two postings and two wage accruals with their own booked hours.
- Negative regression: re-completing the same field-cut (retry) must find its
  own posting and must not double-post.

## NEW-02 (High) Zoned flower cuts bypass the cooler gate and hand-cut labour

- Evidence class: source-verified.
- Exact symbols: `applyZoneDECommit` harvest branch
  (`engine/crop-zone-commit.ts:461-500`) applies only the quality overlay;
  the whole-field path gates on `flowerCoolingGate`
  (`engine/crop-completion.ts:1445-1478`) and posts
  `postFlowerCutLabour` (`:1520-1526`). Readiness is bloom-only
  (`crop-zones.ts:717-728`).
- Why it matters: a flower cut on a zoned field books grade/stem lots with no
  serviceable-cooler gate and no crew hours or wage bill, so the cutter's
  defining crew-operable constraint is bypassed exactly where zones are used.
- Fix: route the zoned flower harvest through the same settlement seam as the
  whole-field path (cooler gate, `postFlowerCutLabour`, nutrient settlement),
  e.g. a shared `settleFlowerCut` used by both callers.
- Positive regression: a zoned cut with no serviceable cooler queues the
  order; with a cooler it posts exactly one hand-cut wage line.
- Negative regression: non-flower zone harvests keep their current path and
  costs unchanged.
- Collision: this is the same family as the zoned-harvest findings in the
  canola/soybean/sunflower/winter-wheat reports (synthesis
  `02-cross-report-conflicts` §8); fix the shared helper once rather than per
  crop.

## Enhancement pass summary

- FC-04: Confirmed (Medium). FC-01: Confirmed (Low). FC-02: Confirmed (Low).
  FC-03: Confirmed (Low).
- Corrected: none. Invalidated: none. Superseded: none. Needs-runtime: none.
- New: NEW-01 (High), NEW-02 (High).
- Counts: 4 confirmed / 0 corrected / 0 invalidated / 2 new.
