# Milking parlor findings and fixes

No Critical finding was established from source.

---

## MP-M1 - No consolidated parlour-crew observation

- **Severity**: Medium
- **Location**: `src/farmbench/tools/registry/animal-care.ts:2299-2320` (per-herd status exposes `parlorQualified` and individual fields); `src/farmbench/tools/registry/machinery.ts:786-787` (machine status exposes `parlorStalls`/`parlorSessionCows`)
- **What the prompt claims**: stage 11 requires `buildObservation` to disclose the next enabling tool, and the prompt notes list "MK-02 (no consolidated parlour-crew observation)" as a remaining Medium caveat.
- **What current source does**: the pieces exist separately (stalls, session cows, qualified milker boolean, milking hours reserved in `scheduler.ts:273-276`), but there is no single parlour-crew view of hours needed, workers qualified and remaining session capacity.
- **Why it matters**: the agent must reconstruct the staffing picture from several tools, which is material friction in a 2-3 milkings/day cadence.
- **Exact fix**: add a `parlorCrew` block to `get_machinery_status` (or herd status) with `stalls`, `sessionCows`, `hoursForHerd`, `qualifiedWorkers`, `nextMilkingAvailableTick`.
- **Positive regression scenario**: the status shows the crew picture and the agent can plan the next milking in one read.
- **Negative regression scenario**: a full session reports zero remaining capacity.
- Re-verified: `src/farmbench/tools/registry/animal-care.ts:2277-2332` (`get_dairy_status` exposes `parlorQualified` but no stalls/session/hours); `src/farmbench/tools/registry/machinery.ts:786-787` exposes only `parlorStalls`/`parlorSessionCows` (source-verified).

---

## MP-M2 - Winter milking has no frozen-water or icy-approach gate

- **Severity**: Medium
- **Location**: `src/farmbench/tools/livestock/registry-livestock.ts:1470-1490` (weather context); `src/farmbench/engine/machinery.ts#coldStartFailureRisk` (requires a fuel tank; the parlor catalog has `fuel_capacity_l: null`)
- **What the prompt claims**: stage 8 requires frozen water lines or icy approaches to be enforced before a winter milking runs, and a failed cold start to have an actionable recovery.
- **What current source does**: winter milking is allowed; cold weather only raises wear (cold factor 4) and the parlor can lose condition from cold exposure at Night. The 0.25 cold-start mechanic never applies because the parlor has no fuel tank.
- **Why it matters**: the defining winter failure (frozen lines, icy floor) is not modelled, so the agent cannot be blocked or hurt by it.
- **Exact fix**: add a `frozenWaterLine` gate in the collect handler when `tMinC < 0` and the parlor is not laid up/winterised, returning `WATER_LINE_FROZEN` with `enablingTool: 'lay_up_machine'` or a heater action; add an `ICY_APPROACH` wear/refusal when freezing and `force` is not set.
- **Positive regression scenario**: a sub-zero milking without protection is refused or penalised with a specific code.
- **Negative regression scenario**: a heated/laid-up parlor milks normally.
- Re-verified: `src/farmbench/engine/machinery-system.ts:377-383` applies `coldStartFailureRisk` only when `fuelTankL > 0`, and `equipment.json:970` sets `fuel_capacity_l: null`; cold exposure still applies through `winterExposureEligible` at `machinery-system.ts:2557-2562` (source-verified).

---

## MP-L1 - Catalog capability `construct` does not describe milking

- **Severity**: Low
- **Location**: `equipment.json` (`capabilities: ["construct"]`); `src/farmbench/tools/livestock/registry-livestock.ts:1238` (collect path)
- **What the prompt claims**: the parlor is a `construct`-capable specialist (stage 1/2).
- **What current source does**: milking is `manage_livestock action:collect product=milk`; `construct` is the generic structure/loader operation.
- **Why it matters**: catalog drift misdirects the agent; the real capability is not advertised.
- **Exact fix**: add a `milk` capability to the catalog row and update the prompt.
- **Positive regression scenario**: the catalog advertises the action the handler implements.
- **Negative regression scenario**: capacity classification is unchanged.
- Re-verified: `equipment.json:945-970` has `capabilities: ["construct"]`; the live path is `manage_livestock action:collect product=milk` at `src/farmbench/tools/livestock/registry-livestock.ts:1239` (source-verified).

---

## MP-L2 - Milking hours are per milking, not per day

- **Severity**: Low
- **Location**: `src/farmbench/engine/machinery.ts:390-405` (`PARLOR_HOURS_PER_40_COWS = 2.5` per milking)
- **What the prompt claims**: 2-3 h/day per 40 cows.
- **What current source does**: 40 cows at 2 milkings consume 5 h/day; at 3 milkings, 7.5 h/day.
- **Why it matters**: prompt drift; the labour cost is double the prompt's figure.
- **Exact fix**: amend the prompt to "2.5 h per 40 cows per milking" or change the constant if the daily figure is intended.
- **Positive regression scenario**: n/a (documentation).
- **Negative regression scenario**: n/a.
- Re-verified: `src/farmbench/engine/machinery.ts:390-405` - `PARLOR_HOURS_PER_40_COWS = 2.5` multiplied by `milkingsPerDay` (source-verified).

---

## MP-L3 - The parlor imposes no housing cap

- **Severity**: Low
- **Location**: `registry-livestock.ts:1322-1332` (stalls cap concurrent cows); housing capacity lives in `src/farmbench/engine/housing.ts`
- **What the prompt claims**: stage 1/2 describe a housing cap imposed by the parlor.
- **What current source does**: the 6 stalls cap simultaneous milking only; herd housing capacity comes from the housing facility.
- **Why it matters**: prompt drift; the parlor is milking throughput, not housing.
- **Exact fix**: amend the prompt, or add a parlor-bound housing cap if that is the design intent.
- **Positive regression scenario**: n/a.
- **Negative regression scenario**: n/a.
- Re-verified: `src/farmbench/tools/livestock/registry-livestock.ts:1292-1322` caps concurrent/session cows only; housing limits live in `src/farmbench/engine/housing.ts` (source-verified).

## New findings (enhancement pass)

### NEW-01 - Parlor session counter never releases, capping a herd at 6 milked cows per day

- **Severity**: Critical
- **Evidence class**: source-verified.
- **Location**: `src/farmbench/tools/livestock/registry-livestock.ts:1306-1322` (session gate), `:1457-1465` (session cows written as `sessionCows + requestedCows`); the only writes to `parlorSession*` are these (grep); herd sizes are 6-40 head (`src/farmbench/tools/livestock/livestock.ts:69`).
- **What the prompt claims**: 6 stalls cap concurrent cows and the herd runs 2-3 milkings/day within the published hours.
- **What current source does**: the session key is the calendar day and a successful collect permanently adds `requestedCows` for that day. With no `animalIds`, a 40-cow herd is refused `PARLOR_OVER_CAPACITY` outright; even a 4-cow herd is refused `PARLOR_BUSY` on its second milking of the day (4+4 > 6). The `PARLOR_BUSY` `enablingTool: 'sell_product product=milk'` does not clear the session.
- **Why it matters**: the parlor cannot deliver the advertised 2-3 milkings/day for any herd larger than 3 cows, and cannot milk a normal 6-40-head herd in one day - a core-loop blocker for the dairy enterprise.
- **Exact fix**: treat `parlorSessionCows` as occupancy rather than a day ledger - release the batch when the collect completes, or key it to a milking session/window and reset after each successful collect; keep `requestedCows <= stalls`. Point the `PARLOR_BUSY` `enablingTool` at a recovery that actually clears the session.
- **Positive regression scenario**: a 40-cow herd is milked in batches of <=6 through the day and a 4-cow herd completes both milkings.
- **Negative regression scenario**: a request with more cows than stalls is still refused `PARLOR_OVER_CAPACITY`, and no cow is milked twice in one session.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| MP-M1 | Confirmed - no consolidated parlor-crew view |
| MP-M2 | Confirmed - no frozen-water/icy-approach gate; cold start never applies to the parlor |
| MP-L1 | Confirmed - catalog `construct` vs the live collect-milk action |
| MP-L2 | Confirmed - hours are per milking |
| MP-L3 | Confirmed - no parlor housing cap |
| NEW-01 | New - parlor session never releases, capping the herd at 6 cows/day |

Confirmed 5 / corrected 0 / invalidated 0 / new 1. All dispositions are source-verified; runtime was not re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-PARLOR` - Parlor stalls released per milking round (not per day). Source: `tools/livestock/registry-livestock.ts`. Test: `tests/unit/engine/enh-parlor-sessions.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
