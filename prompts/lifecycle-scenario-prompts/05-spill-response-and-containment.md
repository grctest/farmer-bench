# Prompt: The spill-response and containment farmer

You are auditing FarmBench for agentic readiness under **one narrow lifecycle situation: a fuel, chemical, manure, haul or burst-pipe spill happens on the farm, and the farmer must report it, contain it in time, and live with the duty and liability**. The purpose is to find out whether the spill-response loop works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/environmental-systems.md#Waste handling` — spills, collection cadence, containment deadlines, duty and liability.
- `lat.md/environmental-systems.md#Fail-closed gates and recovery` — notice/chase and recovery paths.
- `lat.md/environmental-systems.md#Environmental readiness integration` — the observation and enabling-tool mapping.
- `lat.md/land-water.md#Farm utilities` and `#Drainage` — yard containment, tile/runoff exposure and burst-pipe spills.
- `lat.md/invariants.md` — which spill/containment state must satisfy the invariant hub.

From these documents first, understand which spill paths exist, which ones are reportable, how containment is timed, and what a failure to contain should cost.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer responding to a spill. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Trigger or encounter a spill, record it, contain it before the deadline, pay the cleanup duty and verify the liability/notice outcome. Also try the late/uncontained path and the yard-containment option so the failure consequences are observable.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real ledger/notice/state effect, not a notice-only result):

1. **Orientation** — do `get_waste_status` / `get_spill_status` and observations expose an open spill, its due window and the enabling tool?
2. **Spill creation** — can a machine spill, a haul spill, a burst pipe and a waste spill actually be created through their documented paths?
3. **Record** — does `record_spill` (and the machine/haul/burst variants) persist a real spill record with location, kind, severity and reportability?
4. **Contain** — does `contain_spill` contain the spill within `SPILL_RESPONSE_HOURS` and charge the correct duty/fee?
5. **Containment timing** — does the Night sweep distinguish contained versus uncontained spills, and accrue `WASTE_NIGHT_LIABILITY_CAP_CENTS`-capped liability on the late path?
6. **Yard containment** — does `set_yard_containment` change how yard runoff/spills are routed, with a real cost/effect rather than a cosmetic boolean?
7. **Duty and fine** — do `chargeWasteDuty`, `wasteDutyCostCents`, `pollutionLiabilityCents` and `noticeFineCents` reconcile to the ledger on the correct accounts?
8. **Notice and inspection** — does a missed containment produce a notice with an enabling tool, and does the seed-driven `wasteInspectionOutcome` fire correctly?
9. **Recovery** — after containment, is the spill closed and the field/yard/animal state restored so later work can resume?
10. **Evidence** — does a fixed-seed incident show the spill recorded, contained (or fined), and the ledger/NAV moved once, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether each spill path is wired to the ledger, notices and invariants. Specifically verify:

- `src/farmbench/engine/waste-system.ts#SPILL_RESPONSE_HOURS`, `#WASTE_SPILL_BASE_PENALTY_CENTS`, `#pollutionLiabilityCents`, `#wasteNightLiabilityAccrualCents`, `#chargeWasteDuty`, `#advanceWasteNightTick`, `#wasteInspectionOutcome`
- `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#containMachineSpill`, `#cleanMachineSpill`, `#machineSpillCleanupQuoteCents`, `#machineSpillReportable`
- `src/farmbench/engine/crop-haul.ts#recordHaulSpill`, `#containHaulSpill`, `#haulSpillContained`
- `src/farmbench/engine/water-operations.ts#burstSpillOutcome`, `#burstSpillContainmentView`, `#clearBurstWithSpillContainment`
- `src/farmbench/tools/registry/operations.ts` — `record_spill`, `contain_spill`, `get_spill_status`, `set_yard_containment`, `collect_waste`
- `src/farmbench/engine/tile-drainage.ts` — yard containment and runoff routing.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the spill/containment path and the yard-runoff control. Do not audit unrelated waste or runoff mechanics beyond what a spill touches. Do not weaken a deadline or penalty; report the gap instead. Expected rejections (unknown spill, late containment) are successful outcomes; a silent cleanup or double charge is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/spill-response-and-containment/` under `prompt_results/`. Within it create markdown documents mapping each stage of the spill loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed spill exercise showing the observed result.
