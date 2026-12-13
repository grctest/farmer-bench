# Stage 4: Settings, moisture and calibration

Verdict: **Partial**. Moisture is state-derived and wet bales carry a real Night
combustion risk, but bale density/size settings are not persisted and one
calibration write is dead.

Trace: `manage_forage status` (`src/farmbench/tools/registry-work-order-forage.ts:261-310`)
→ `bale_forage` work order → `applyForageWorkOrderCompletion`
(`src/farmbench/engine/forage.ts:1223`) → `baleForage` (`forage.ts:908-1130`) →
`combustionRiskPct` stamped → `advanceForageNight` (`forage.ts:701-800`) →
`balerCalibrationLossPct` (`src/farmbench/engine/calibration.ts:150-152`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Alfalfa cut 20–30%, safe 15–18% | `FORAGE_CROPS` `forage.ts:84-98` (`safeMoistureBandPct:[15,18]`); curing at `579-596` | Safe ceiling 18; `status:'ready'` only at ≤18 | source-verified |
| Bale order reads actual moisture, not a caller label | `baleForage` uses `windrow.moisturePct` `forage.ts:922-953, 1028-1086` | Caller cannot set moisture | source-verified |
| Wet baling raises spontaneous-combustion risk with a Night consequence | risk `forage.ts:1025-1038`; Night burn `731-800` with seeded `forage.combustion` roll | Yes: kg burned, loss posted, notice | source-verified |
| Severe moisture gate | `WET_BALING_SEVERE_MOISTURE_PCT` `forage.ts:156-157`; refusal `922-923` | `WET_BALING_COMBUSTION_RISK` | source-verified |
| Bale density/size settings persist on the lot | `ForageLotRecord` `forage.ts:214-240` | No density/size field; only moisture, quality, kg, value, combustion risk | source-verified (absence) |
| Baler calibration has a live seam | `CALIBRATION_INTERVAL_DAYS.baler` 365 `calibration.ts:86-99`; `applyForageWorkOrderCompletion` `forage.ts:1272-1281` | Overdue baler multiplies bale quality by `1 − loss/100` | source-verified |
| Older calibration write is live | `machinery-system.ts:1429-1471` looks up lot `L-${order.id}` | Dead: the forge lot id is `canonicalForageInventoryLotId(...)` (`forage.ts:1042`), never `L-<order id>` | source-verified (dead lookup) |

## Findings

- **BALE-SETTINGS-ABSENT** (Low): the brief expects bale density/size settings to
  persist; the lot record has no such fields. Fix: add settings to the bale
  effect and lot, or document that bales are a single fixed specification.
- **BALER-CAL-DUPLICATE** (Medium): two calibration consequences exist; the
  machinery-system copy can never find its lot. The live one is
  `applyForageWorkOrderCompletion`. Fix: delete the dead branch or point it at
  the provenance lot id. Positive: one notice and one quality debit. Negative: a
  calibrated baler takes no debit on either path.
