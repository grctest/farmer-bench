# 04 Capacity purchase — mutation persists and is visible

**Verdict:** works, with a steep qualification path. `buy_machine` and `hire_worker` mutate persisted state, post real cost and immediately change what the capacity readouts report. Hiring a hand alone does not make it bindable for machine work.

**Evidence:** `source-verified`, `runtime-probed` (`probe-01`, `probe-02`, `probe-03`).

## Purchase tools

- `buy_machine` — `src/farmbench/tools/registry/machinery.ts` (tool entry, line 874). Validates catalog row and tier (`machineTierAllowedFor`, line 896); refuses `TIER_NOT_QUALIFIED` (T3 requires `equipment_training`), `DUPLICATE_EQUIPMENT`, `LEAD_TIME_EXCEEDS_HORIZON`; used listings (`used: true`) have `leadTimeDays = 0` and arrive the same tick; new units carry dealer lead time; owner time 0.25 h; idempotent replay by equipment order key.
- `hire_worker` — `src/farmbench/tools/registry/labor.ts` (line 335). Refuses `HEADCOUNT_EXCEEDED` above `OWNER_SPAN_OF_CONTROL`; seeds the market candidate from run seed + week; clamps skill to the market ceiling; posts `HIRING_COST_CENTS` (5,000¢ base, season surge up to 1.25×); adds `employed: true`; records onboarding ramp days when skill < 0.8. `manage_workforce` action `hire` (registry/workforce.ts) delegates to the same handler.
- `configure_machine` — `src/farmbench/tools/registry/machinery-configure.ts:148`. Attaches an implement/header to a power unit with power and capability validation.
- Supporting gates: `manage_workforce` action `specialty` (`setWorkerSpecialty`), action `certify` (`attemptCertification`, 6,000¢ seeded exam, 0.7 base pass probability), and `buy_ppe` (`src/farmbench/tools/registry/compliance.ts:972`).

## Probe evidence (seed 1, day 1)

`probe-01-capacity-orientation.seed1.out`:

| Action | Result | `get_action_capacity` |
|---|---|---|
| `hire_worker {role:'operator', index:0}` | `OK`, `W-1`, skill 0.77, wage 2643¢/h, hiring cost 6856¢, 16-day ramp | `crew` 1 → 2; `schedulableCrew` 1 → 2; `crewHours` 6 → 10.8 |
| `buy_machine {skid_loader_bucket, used:true}` | `OK`, 75,000¢ | `machines` stays 10 (yard-only excluded); observation `machineSlots` 10 → 11 (**F-01**) |
| `buy_machine {subsoiler, used:true}` | `OK`, 472,500¢ | `machines` 10 → 11 |
| `buy_machine {row_crop_tractor_300, used:true}` | `TIER_NOT_QUALIFIED` (T3) | — |
| `manage_workforce {action:'certify', workerId:'W-1', certification:'equipment_training'}` | `OK`, 6000¢ | cert stored on W-1 |
| retry `buy_machine {row_crop_tractor_300, used:true}` | `OK` | `machines` 11 → 12 |

`probe-03-phase-recompute.seed1.out` shows the same changes persisted across phase transitions: `crew` 2 and `machines` 11 in afternoon and evening (and then `machines: 0` on the next morning after the day-1 winter lay-up; see [05-rebinding.md](05-rebinding.md)).

## The hire is not operation-ready (F-03)

Probe 02 (`hireOnly` block) creates a till order and tries to bind the fresh hire `W-1`:

1. `activate_work_order {operator:'W-1'}` → `REGULATORY_BLOCK`, `required: 'equipment_training'`, `enablingTool: 'manage_workforce'`.
2. After `manage_workforce {action:'specialty', specialty:'machine_operator'}` → still `REGULATORY_BLOCK` on `equipment_training`.
3. After the certification exam and PPE purchase (`buy_ppe` gloves and hearing) the hand can bind; the full expanded prep sequence is: `hire_worker` → `specialty` → `certify` → `buy_ppe` ×2 → `buy_machine` ×2 → `configure_machine` ×2 (nine tool calls, then a fresh session for the window because the round budget is 10 per phase).

This matters for the capacity-rebind guarantee because `get_action_capacity` reports `crew: 2` and `schedulableCrew: 2` immediately after the hire, while the second slot cannot be filled for any machine operation until the agent discovers and pays for two more gates (specialty, equipment training; in practice PPE as well). The readout name `schedulableCrew` is therefore misleading. `lat.md/scheduler.md#Crew capacity caveat` (line 98) says "hiring or buying kit raises binding capacity"; the probe shows the raise requires the qualification chain.

## Winter lay-up hazard (F-04)

`isFreezingSeason` (`machinery.ts:1595`) is true for `day <= 45 || day >= 330`. The seed-1 run starts on day 1, and `applyMachineLayUp` (`machinery-system.ts:2603`) automatically lays up every idle machine at Night when freezing, with only a covered shed required. Probe 03 shows `machines: 0` the next morning after the day-1 purchases. Probe 02's expanded branch avoided this by keeping its two orders active in the same morning; a purchase that sits idle across the first Night becomes `MACHINE_LAID_UP` on activation (observed when the probe attempted to continue into day 2). Recovery exists but requires `end_day` (to exit the reflection window) followed by `unlay_machine` per machine — an expensive and non-obvious path for an agent that just bought capacity.

## Fixes

- Make the qualification gap visible before the agent spends: extend `get_action_capacity` with `crewQualifiedByOperation` (or `qualifiedCrew: {till: 1, spray: 0}`) computed from `operatorQualifiedForOperation`, and name the missing gates (`equipment_training`, `machine_operator`, PPE) with `enablingTool` hints in the hire response.
- Either treat `equipment_training` as part of the `hire_worker` onboarding for `machine_operator` roles, or price/label the onboarding ramp and certification requirement in the hire description (it currently mentions "Certifications cannot be declared at hire; earn them through the paid exam" but not that a fresh operator cannot bind a machine order at all until then).
- For winter lay-up, add a `laidUpMachines` count and `layUp` warning to `get_action_capacity`/`get_observation`, so a day-1 purchase is clearly at risk before the Night pass rather than silently becoming `MACHINE_LAID_UP`.
- Pass `catalog.equipment` into the `capacityResourcesForState` call in `registry-work-order-activation.ts:168` and `registry-work-orders.ts:2910` (F-01).
