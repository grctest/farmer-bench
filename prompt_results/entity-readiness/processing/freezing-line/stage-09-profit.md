# Stage 9 — Profit, invariants and repeatability

Gate result: **Source-derived only** — no fixed-seed run was executed (runtime **not
re-probed**). Technical support and economics are reported separately.

## Fixed-seed season (recorded parameters)

| Parameter | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` |
| Horizon | 365 days |
| Probe status | **not executed** |

## Source-derived economics (single freezing line, conforming potato input)

`PROCESSING_LINES.freezing` + `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25` + catalog price
`potato = 1200¢/cwt` (1 cwt = 45.359 kg → 26.46¢/kg):

| Line item | Per kg raw input | Per full-capacity day (300 kg) | Per year (365 days) | Basis |
|---|---:|---:|---:|---|
| Output | 0.97 kg | 291 kg | 106,215 kg | source-derived |
| Register revenue @ 1,500¢/kg | 1,455¢ | 436,500¢ | 159,322,500¢ | source-derived |
| Labour (6 min × 25¢) | 150¢ | 45,000¢ | 16,425,000¢ | source-derived |
| Energy (480¢/kg) | 480¢ | 144,000¢ | 52,560,000¢ | source-derived |
| Raw potato cost | 26.46¢ | 7,937¢ | 2,896,700¢ | source-derived |
| **Contribution** | **798.5¢** | **239,563¢** | **87,440,800¢** | source-derived |
| Capital | — | — | 5,600,000¢ | `PROCESSING_LINES.freezing` |
| Simple payback | — | — | **≈ 23.4 days** at full capacity | source-derived |

Caveats:
- Assumes the 300 kg/day input cap is fed by harvested produce and sold inside 180 days.
- Processing labour is a **cash charge only**; `processValueAddedBatch` schedules no workers
  and consumes no owner hours (`VALUE_ADDED_LABOUR_CENTS_PER_MINUTE`), so crew capacity does
  not throttle the line in the current model. This is a modelling limitation, not a money mint.
- No spoilage is modelled unless the lot is held 180 days past batch production; with a
  180-day shelf life and 300 kg/day output, an agent that leaves the lot unsold loses 60 % of
  book value once and can then dispose at a further `LOT_DISPOSAL_COST_CENTS` charge.
- The margin is large relative to other lines (e.g. canning: 0.90 × 1,200 − 660 = 420¢/kg raw)
  and should be treated as a calibration question, not a proved result (FRZ-13, Low).

## Invariants

- `MAX_PROCESSING_LINES = 6` and `MAX_PROCESSING_BATCHES = 24` are enforced in
  `buildProcessingLine`/`processValueAddedBatch` and asserted by
  `assertValueAddedState` (`invariants-extra.ts:1030`), wired into `assertStateInvariants`
  (`invariants.ts:168`), which `runTick` (`tick.ts:122`) runs on every tick by default.
- Line and structure share one id; `sell_structure` is blocked while the line is installed
  (`structures.ts`), and the NAV `structures` bucket counts the structure once
  (`scoring.ts#structureNavBasisCents`).
- Finished inventory is in the NAV `inventory` bucket at book value; no double count of
  processing capital.
- `advanceProcessingNight` write-down is cash-neutral and single-shot; `disposeExpiredFinishedGood`
  posts a once-keyed balanced entry.

## Repeatability / persistence

- `extendedSystems.valueAdded.lines` persists across ticks and the year boundary; a second
  season reuses the line instead of buying it again (`buildProcessingLine` would refuse
  `ALREADY_INSTALLED`).
- Batch sequence (`batchSequence`) and line high-water are retained when records are pruned —
  except that `processValueAddedBatch` drops `lineHighWater` (FRZ-01).
- Night pruning (`activeProcessingBatches`) removes records whose output lot is gone; sold
  batches disappear on the next processing or Night pass.
- The deadline mirror in `state.scheduled` is not pruned (FRZ-06).

## Technical support vs economics

| Axis | Result |
|---|---|
| Technical support | Build, process, spoil, sell and observe paths all exist and are reachable from the public registry; the loop can be driven by an agent without hidden state. Defects in FRZ-01..FRZ-12 reduce reliability. |
| Economic viability | Positive per-unit margin at the register price under source-derived assumptions; **not** a proved entity profitability and not runtime-probed. |
