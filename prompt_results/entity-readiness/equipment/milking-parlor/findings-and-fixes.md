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
