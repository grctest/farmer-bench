# Stage 3 — Cold-start risk

Question: does summer diesel in freezing weather create real failure risk, and where is the upset magnitude?

## Design intent

`lat.md/machinery-labor.md#Machinery wear` names `coldStartFailureRisk` as an availability gate; `lat.md/environmental-systems.md#Environmental readiness integration` says cold-start risk settles in a 365-day run.

## What works (source-verified + runtime-probed)

- `src/farmbench/engine/machinery.ts#coldStartFailureRisk(winterDiesel, freezing)` (`:1307-1313`) returns 0 when not freezing, 0 with winter diesel, and **0.25** with summer diesel in a freeze. **Runtime-probed:** `(false,true)=0.25`, `(true,true)=0`, `(false,false)=0`.
- `src/farmbench/engine/machinery.ts#sprayerWaterFreezeRisk` (`:1322-1324`) returns the same 0.25 band for implements without onboard diesel, and `machineColdExposureLossPct` (`:1331-1345`) scales nightly condition loss by temperature severity and risk, capped at 8% per night.
- `src/farmbench/engine/scheduler/machine-capability.ts:233-249` refuses work with `COLD_START_REFUSED` when `winterDiesel === false` and the freeze predicate is true, giving `refuel` as the enabling tool. The code is registered in `tools/tool-codes.ts:190,683`.
- `applyFuelColdNotice` (`machinery-system.ts:1355-1404`) emits a once-per-day `FUEL_GELLING_RISK` notice for summer-fuel machines on active freezing work.

## What is broken / missing for an AI agent

- **Stale symbol:** the prompt cites `src/farmbench/engine/machinery-system.ts#COLD_START_UPSET_PCT`; a full `src/` grep finds no such symbol. The 0.25 magnitude is an inline literal in `machinery.ts:1312` and duplicated at `:1323`. Record this as a stale citation rather than inventing a constant.
- The risk is binary at 0.25 regardless of how far below freezing the day is; only the separate exposure loss scales with temperature (`machinery.ts:1338-1345`). A mild 1 °C freeze and a −20 °C freeze carry the same start risk.
- `COLD_START_REFUSED` only triggers when `winterDiesel === false` explicitly; an undefined grade (legacy machine) is not refused, so default machines bypass the gate.

## How to fix

- Export a named `COLD_START_UPSET_PCT = 0.25` from `machinery-system.ts` (or `machinery.ts`) and use it in both risk helpers.
- Scale the risk by freeze severity and treat `winterDiesel !== true` as summer grade at the capability gate.
