# 06 — Recovery: does the system work again after repair?

**Verdict: works.** `repair_burst_pipe` clears the stamp and the irrigation gate; the field can
be irrigated again immediately. A repaired field stays safe for the remainder of the same crop
year (once-per-field-year burst notice), then the obligation re-arms on the next crop year.

## Mechanics

- `src/farmbench/engine/water-rights.ts#burstActive` (line 1137): `absoluteDay(clock) <
  burstUntilDay`; after day 306 (285 + 21) the gate would clear on its own even without a
  repair, but the stamp and notice remain until `repair_burst_pipe`.
- `src/farmbench/engine/water-rights.ts#clearBurstFromField` (line 1153): removes
  `burstUntilDay` and `burstCostPosted`; `repair_burst_pipe` is the only clearing path.
- `src/farmbench/engine/water-rights.ts#pipeBurstIrrigationGate` / `applyBurstFromField`
  (line 1179): returns `PIPE_BURST_ACTIVE` while `burstActive`.
- `src/farmbench/engine/agronomy-field-weather.ts:268` notice id
  `NOTICE-BURST-PIPE-<fieldId>-<yearIndex>` — once per field per crop year.

## Runtime evidence (seed 1)

`repairRecovery` in `probes/probe-winterisation.seed1.out`:

```json
"irrigateBeforeRepair": {
  "code": "PIPE_BURST_ACTIVE",
  "data": { "fieldId": "F-001", "burstUntilDay": 306, "enablingTool": "repair_burst_pipe" }
},
"irrigateAfterRepair": {
  "code": "OK",
  "data": { "operation": "irrigate_run", "fieldId": "F-001", "status": "active" }
},
"repairAgain": { "code": "NO_IRRIGATION_NEEDED" },
"statusAfter": { "fields": [{ "fieldId": "F-001", "burstActive": false, "burstUntilDay": null }] }
```

Notes on the `irrigateAfterRepair` result: it was run with `mm: 1` (the well's remaining
capacity was ~1.22 mm that day) on warmed ground (`temperatureC: 15`). With `mm: 10` on the
same day the gate passed the burst check and then correctly returned `WELL_CAPACITY_EXCEEDED`
— i.e. the burst block was gone and only the normal well-capacity limit applied
(ad-hoc dispatcher check, seed 1).

Same-year repeat check (`repeatFreeze`):

- Repair at day 286, then advance to the next cold Night (day 287): `fieldBurstUntilDay: null`,
  `burstPostings: 1`, `noticesAfterNextColdNight: 1` (the original notice is still in the
  log; no second notice or charge was added).

Next-year re-arm (`pure.winterisationStatus`):

- A stamp from year 0 checked at year 1, day 281 returns
  `{ winterised: false, overdue: true }`, so the system must be winterised again each crop year.

## What works

- Immediate recovery through the public repair action; the physical gate disappears with the
  stamp.
- The once-per-field-year key prevents a repaired run from being billed/burst repeatedly in one
  season (the cost of skipping close-out is bounded to one 65,000 c hit plus the 21-day outage).
- The obligation correctly re-arms in the next crop year.

## Gaps

- The **21-day window** means a field left faulty self-recovers for irrigation after
  `burstUntilDay` passes even without `repair_burst_pipe` (`burstActive` false). That matches
  `lat.md/land-water.md` ("disables irrigation for 21 crop-year days"), but an agent that
  simply waits 21 days can skip the repair entirely and still irrigate — the only remaining
  penalty is the posted 65,000 c. If the design intent is "a burst must be repaired", the gate
  should use the stamp existence (`burstUntilDay !== undefined`) rather than `now < until`, or
  the 21-day stamp should be re-checked at completion. (`source-verified` comparison; not a
  blocking defect against the documented behaviour.)
- After repairing, the field is **still overdue** until winterised (probe `statusAfter`
  `winterised: false, overdue: true`), and the agent is correctly pointed at
  `winterise_irrigation` so the next crop year is protected.

## How to fix

No blocking fix. If "repair is mandatory" is desired, change `burstActive` to
`field.burstUntilDay !== undefined` (or add a `burstRepaired` boolean) so the gate stays closed
until the repair action clears it; keep the 21-day value for the repair deadline advisory.
Regression: after `repair_burst_pipe`, `burstActive` false and `irrigate_field` no longer returns
`PIPE_BURST_ACTIVE`; a new crop year without a new stamp returns `isWinterised: false`.

