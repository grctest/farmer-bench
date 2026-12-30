# Stage 04 — Best and worst use

**Stage verdict: partially functional.** Good use (in-window, one or two active
records) improves soil N, quality multipliers and possibly yield; over-application
charges a documented waste penalty and raises an alert; stale records stop
contributing. Out-of-window use is the failure path and is currently a harness
fault (C-1), and the stage window is hidden (M-2). There is no crop "burn"
mechanic for compost, and no carryover/leaching penalty beyond the soil pool's
existing losses.

## Evidence matrix

| Good/bad use | Intended outcome | Result | Evidence class | Source |
|---|---|---|---|---|
| Correct rate (1 acre-unit per treated acre) | N 18 kg/ha, uptake 1.04, water +0.08 | pass (whole-field) / fail (zoned, H-1) | source-verified | `soil-amendments.ts:28-37`; `agronomy.ts:1451,1879,2048` |
| Correct timing (bare/pre-plant or before flowering) | accepted in-window | pass | source-verified | `amendmentApplicationInWindow` (`:108-111`) |
| Out-of-window (flowering, grain_fill, mature) | specific, recoverable refusal | **fail** — `OUT_OF_WINDOW` is unregistered → `HARNESS_ERROR` | source-verified | `:102-111`, `:236-238`; `dispatcher.ts:1607-1625` (C-1) |
| Over-application (third simultaneous same id) | waste penalty + observable alert | pass | source-verified | `MAX_ACTIVE_AMENDMENTS_PER_ID = 2` (`:216`); penalty `:265-273`, `:286-287`; alert `:407-418` |
| Stale/expired use | no effect, no lingering credit | pass for effect; **fail** for slot reuse | source-verified | `isActiveAmendment` (`:200-210`); no pruning (C-2) |
| Leaching | amendment N enters the nitrate pool and is lost with drainage | pass | source-verified | `agronomy.ts:1451-1461`; `nitrateLeachingKgHa` (`soil.ts:494`) |
| Carryover/burn | not modelled for compost (no salt/burn term in the amendment path) | n/a by design | source-verified | only uptake/water/N fields exist on `AMENDMENT_PROFILES` |
| Observable bad use | alert names over-application and expiry | pass | source-verified | `amendmentAlerts` (`:388-430`); joined in `observe-views.ts:7642` |

## End-to-end trace

- **Public tools:** `apply_soil_amendment` (write, M/A/E),
  `get_amendment_status` (read, `*`), `get_field_status`/`get_observation`
  (read, `*`).
- **Handler:** `soilAmendmentToolEntries` → `applySoilAmendment`; over-application
  computed from active records on the same field (`isActiveAmendment`) and added
  to both the cash requirement and the ledger (`:265-287`, `:331-343`).
- **Engine mutation:** record with `overApplicationPenaltyCents`; active records
  only count above 2.
- **Scheduler/Night caller:** none; the penalty is synchronous. The 30-day
  expiry alert and over-application alert fire from `buildObservationTail`
  (`observe-views.ts:7642`).
- **Persisted state:** `FieldState.amendments` and the record's
  `overApplicationPenaltyCents`.
- **Ledger/NAV:** penalty credited to `cash` and debited to `fertilizer`;
  the record's book cost is expensed.
- **Observation:** alert ids
  `amendment:over_applied:<field>:<record>` and
  `amendment:expiring:<field>:<record>` with
  `enablingTool: 'apply_soil_amendment'`; `get_amendment_status` shows records
  and the factors.

## Notes

- Over-application on a third stack is charged but **not blocked**, so an agent
  can waste 900¢/acre repeatedly; it is visible in the record and alert.
- The window rule is stage-based only (no calendar window); a winter-bare field
  is always allowed. The allowed stages are not published (M-2).
- Out-of-window and stale paths are the "worst use" gates; C-1 and C-2 are
  recorded in [findings-and-fixes.md](findings-and-fixes.md).
- Runtime path not probed.

