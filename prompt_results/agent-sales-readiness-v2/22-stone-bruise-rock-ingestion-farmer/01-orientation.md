# Stage 1 — Orientation

**Question:** does `buildObservation` expose stone load, rock-risk zones and
machine condition before fieldwork?

**Docs:** [[crops#Crops and soil#Soil#Soil state, stress, and field settlement]],
[[crops#Crops and soil#Yield and harvest#Harvest grading and settlement]],
[[machinery-labor#Machinery, labor, and stores#Machinery wear]],
[[tools#Agent tools#Observations]].

## What works

- **Stone load is on the field record.** `src/farmbench/engine/observe-views.ts#projectFieldBlocks`
  publishes `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneAfterPick`
  and `stoneBruiseRiskAfterPickPct` (lines 3464–3479), typed on
  `src/farmbench/engine/observe.ts#FieldObservation` (`stoneLoad`, `stoneCeiling`,
  `stoneBruiseRiskPct`, lines 1153–1155). A live dispatcher probe
  (`createSession` → `get_observation`, seed 1) returned
  `stoneLoad: 2, stoneCeiling: 1, stoneBruiseRiskPct: 8, stoneAfterPick: 1,
  stoneBruiseRiskAfterPickPct: 4` for F-001. That is a usable before/after read.
- **Machine condition is readable.** `src/farmbench/engine/observe-views.ts`
  publishes `condition` (line 2562) and `readyTick`/grounded flags for machinery
  (lines 2810–2824), and `outOfService` is in the machinery rows.
- **A planting warning names the stone concern.** `src/farmbench/tools/registry-work-order-planting.ts`
  pushes `stone_load:<n>:pick_before_lifting` for potato, sugar beet and dry bean
  (lines 389–394).
- **`get_field_status` reports `stoneLoad`** (`src/farmbench/tools/registry/observability.ts`,
  line 640), with a fruit-specific dockage note.

## What is broken or missing

1. **No rock-risk readout.** Nothing publishes `stoneDamageProbability`, the
   expected rock-ingestion bill, or the machine's rock-trap state before a
   harvest. `rockIngestionOutcome` is settlement-only
   (`src/farmbench/engine/harvest.ts#rockIngestionOutcome`, lines 516–527). An
   agent cannot see that harvesting the opening F-001 (stone 2) will cost at
   least 25,000c and two machine-days.
2. **No rock-trap state exists to read.** `RockTrapState` is declared on the
   machine seam (`src/farmbench/engine/state/foundation-seams.ts`, line 519) but
   is `engaged: undefined` on every opening machine and is never written (see
   Stage 7).
3. **No enabling tool for stone picking.** The observation shows the stone risk
   but names no tool; `stone_pick` has no entry in
   `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` and no
   `enablingTool` hint in the field block. The only hint is the free-text
   planting warning. The agent must know to call
   `start_work_order {operation: 'stone_pick'}`.
4. **`get_field_status` shows load but not risk.** The bruise/ceiling fields are
   only in the full observation, not the field-status tool.
5. **The sales decision slice does not reach the agent.** See Stage 8 / finding
   F4: `buildSalesObservationSlices` is pruned to `undefined` by the 900-char
   budget on any farm with inventory, so sale opportunities, grade outcomes
   and buyer terms (each carrying an `enablingTool`) are absent from the
   default observation.

## Verdict

**PARTIAL.** Stone is well oriented; rock risk and the mitigation surface are
not. An agent can see the hazard but not its price or its remedy.

## Fix

- Publish `rockTrapEngaged`, `stoneDamageProbability` and
  `expectedRockDamageCents` on the field/machine observation and the harvest
  preflight in `registry-work-order-harvest.ts`.
- Add a `stone_pick` lever to `PROFIT_OPPORTUNITIES` with
  `tool: 'start_work_order'`, or stamp `enablingTool: 'start_work_order'` on the
  stone block in `projectFieldBlocks`.
- Mirror `stoneCeiling`/`stoneBruiseRiskPct` into `get_field_status`.
