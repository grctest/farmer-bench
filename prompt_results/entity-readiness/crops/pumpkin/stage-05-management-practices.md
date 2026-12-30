# Stage 5 — Management practices: best and worst

Verdict: **Partially functional (source-verified).** The practice levers are real except scouting-before-spray, which is skipped for pumpkin (M-02).

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `plant_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `scout_field`, `manage_harvest`, `sign_forward_contract`, `manage_bees`, `start_work_order` |
| Reachable | PASS | seed/chemical inventory, machines, operators, calibration and weather gates are explicit |
| Executed | PASS | work-order completion handlers in `crop-operations.ts`, `crop-completion.ts`; machine physics from `machinePhysicsForOrder` |
| Effective | PARTIAL | depth, downforce, calibration, PHI/REI, bee hazard, hand-labour crew all persist and price; scouting gate absent for pumpkin |
| Observable | PASS | `get_field_status` publishes soil temp, trafficability, spray window, calibration, label checks, pollination deficit, next enabling tool |
| Settled | PASS | blocked orders return without mutation and `QUEUED`/`ENABLING_TOOL_REQUIRED` (recoverable); hand-harvest crew gate |
| Repeatable | PASS | work-order ids idempotent by order id |

## Complete trace

- Seeding: 1.5 lb/ac × 3,500 seeds/lb; `planterDepthFactor('pumpkin', 1.0 in, 0.2/in)`; `downForce`/`tyrePressure` fields; final stand `0.85` applied to yield via `yieldPopulationFactor` (`crop-completion.ts:1026-1027`).
- Residue/tillage: `tillage-policy.ts#tillagePolicySettlement`; `MULCH_BONUS_CROPS` (does not include pumpkin — no mulch bonus for pumpkin); no-till conflict blocked.
- Calibration: planter and sprayer calibration checks (`registry-work-order-planting.ts`, `field-work-resistance.ts` / `sprayer-hygiene.ts`).
- Label/PHI/REI: `application-constraints.ts`, `work-order-label-checks.ts`; `sprayEfficacyForField` (overapply/overlap haircut), `storageEfficacyFactor`.
- Scouting: `scout_field` writes scouting observations; the `SCOUT_REQUIRED` spray gate is explicitly bypassed when the crop has no pest profile — which is pumpkin's case (M-02).
- Bloom-time hives: `bees.ts#bloomSprayHiveRisk` → `work-order-label-checks.ts`, field status `pollinationDeficit.bloomSprayHiveRisk`, `observe-alerts.ts` bloom-drift alert. Harvest `harvestBeeHazardFactor` → `beeHazardYieldFactor` on `diseaseFactor` (insecticide at flowering with foraging colonies).
- Pollination contract: `state.apiaryContracts` via `registry-apiary-contracts.ts` (`accept`/`decline`); `activePollinationContractColonyIds` used by `canonicalPollinationFactor` at flowering and harvest.
- Hand harvest: `HAND_HARVEST_LABOUR.pumpkin = { crewSize: 3, hoursPerAcre: 8, costCentsPerAcre: 12,000 }` (`scheduler/capacity.ts`); `harvest_field` requires a `manage_harvest` custom-crew booking covering `crewSize`, `bookedAcres` and the day; otherwise `QUEUED` with `HAND_HARVEST_CREW_REQUIRED` (recoverable).
- Trafficability: `FIELD_NOT_TRAFFICABLE` with `trafficOverride` opt-in.

## Outstanding

- **M-02** scouting gate.
- **M-05** specialty programme documents (`cool_holding_log`, `hand_harvest_labour_record`, `grade_certificate`) are self-declared via `file_specialty_document`, not derived from state.
