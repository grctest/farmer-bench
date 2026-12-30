# 02 — Inspection

**Stage question:** does `inspectionDefectReveal` fire on a defective lot and change the grade the elevator sees?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-elevator-loop.ts`, `--seed 1`)

## Live-caller chain

`inspectionDefectReveal` (`src/farmbench/engine/elevator.ts:734`) is imported by
`src/farmbench/tools/registry/logistics.ts:52` and called from two live tools:

1. `settle_elevator` (`logistics.ts:1860`): the reveal runs **before** grade
   resolution; if `reveal.revealed === true` the code advances the effective
   grade one step down `BIN_GRADE_LADDER` (`logistics.ts:1871-1883`) and passes
   `inspectionDockageCents: reveal.dockageCents` into `buildSettlementTicket`
   (`logistics.ts:2128`). The dockage is then posted as a real cash reduction
   (`logistics.ts:2096-2122`) and the settlement is rejected if the ticket does
   not reconcile to cash (`logistics.ts:2137-2152`).
2. `quote_elevator_inspection` (`logistics.ts:2410`, read-only): publishes the
   same seeded `defectRate`, `dockageShare` and `expectedDockageCents` without
   mutating state.

The seed is the run seed and the draw is keyed by `day` and
`inspection_defect:<lotId>` (`elevator.ts:775`), so a replay is deterministic.

## Runtime probe (seed 1)

Two lots with identical high-risk attributes (16 % moisture, 100 h wet hold,
`crackedGrainPct: 0.2`, grade US No. 1) were settled:

```json
"inspection": {
  "revealingLotId": "L-PROBE-I14",
  "control":  {"code": "OK", "grade": "US No. 1", "cashDelta": 402411, "inspection": null},
  "revealed": {"code": "OK", "grade": "US No. 2", "cashDelta": 385345,
               "inspection": {"revealed": true, "defectRate": 0.1, "dockageCents": 9076}}
}
```

The seeded draw fired on `L-PROBE-I14`, downgraded the grade the elevator sees
from US No. 1 to US No. 2, deducted a 9,076 c inspection dockage, and reduced
cash by 17,066 c versus the control (grade haircut + inspection dockage). The
`inspection_defect` line appears on the ticket and the `INSPECTION_DEFECT`
notice is emitted (`logistics.ts:2166-2180`).

## Verdict

**Works.** The reveal is live, deterministic, changes the grade, and reaches
cash through the reconciled ticket. It is an engine-side receiving inspection,
not an advisory hint.

## Gaps

- The preview tool reports only the probability-weighted `expectedDockageCents`;
  it cannot tell the agent whether the draw will hit (by design). It does not
  publish `binMixingDockage` or the grade-step outcome.
- `inspectionRecommended` is computed (`observe-views-slices.ts:742`) but sits
  in the sales slice that the 900-char budget prunes — see
  [01-orientation.md](01-orientation.md).
- The hidden-defect share (`INSPECTION_DEFECT_DOCKAGE_SHARE = 0.02`,
  `elevator.ts:718`) is documented as provisional with open calibration.

## Fixes

- No functional fix needed on the settlement path.
- Surface `inspectionRecommended` and `defectRatePreview` in `storage.lots`
  (or in the `elevator` slice) so the agent does not have to know the lot id to
  call `quote_elevator_inspection`.

