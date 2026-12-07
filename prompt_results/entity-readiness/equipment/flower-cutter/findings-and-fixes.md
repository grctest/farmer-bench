# Findings and fixes — flower cutter

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## FC-04 (Medium) Economics are not evidenced

- Evidence class: committed-artifact / arithmetic.
- Exact symbols: catalog provenance `estimate/low`
  (`equipment.json:768-771`); hand-cut labour
  (`scheduler/capacity.ts:180-186`).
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
- Why it matters: diesel is debited from the tractor, not the cutter; the
  prompt's "diesel and engine hours" for the cutter are indirect.
- Exact fix: document the tractor-burns-fuel rule, or give the cutter a tank
  if it is meant to be self-powered.
- Positive regression: the tractor tank drains on a cut.
- Negative regression: the cutter row has no independent tank.

## No High or Critical finding

The catalog entry exists with exact scope, the no-combine gate is enforced,
and the crew/specialty/scheduler paths are live. The prompt's Critical-absence
premise is stale, not a current defect.
