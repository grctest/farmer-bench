# Prompt: The week-long power-outage farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-day lifecycle: a storm or grid failure leaves the farm without power for a week, disrupting milking, the bulk tank, water pumps, grain aeration, ventilation and the workshop**. The purpose is to find out whether this utility-outage siege works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md#Farm utilities` — power, water and infrastructure continuity.
- `lat.md/livestock.md#Dairy and processing` — milking, bulk tank and cold chain when power fails.
- `lat.md/machinery-labor.md#Automation and energy entities` — generators, automation and the energy ledger.
- `lat.md/environmental-systems.md#Environmental readiness integration` — aeration and stored-crop risk.
- `lat.md/finance.md#Ledger` — the loss/cost posting of an outage.

From these documents first, understand what loses power, what a generator or manual workaround can save, and what the daily losses look like.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer facing a multi-day outage. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Before the outage, check the generator and fuel; during it, keep the livestock/milk/grain/water systems alive as best you can, decide what to prioritize, and record the losses and repairs. Track each day's critical reads.

## 3. Trace the multi-day loop

Walk each day of the outage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real outage/loss/recovery effect, not a notice-only result):

1. **Outage onset** — does the outage actually set the power-continuity state and appear in observations/alerts?
2. **Milking and tank** — do milking and the bulk-tank cooler fail/hold, and does tank temperature rise toward a dump as documented?
3. **Water supply** — do the well/pump and livestock water fail or depend on backup, and is there a real live consequence?
4. **Grain aeration/ventilation** — do the relevant aeration fans or greenhouse ventilation stop, and does the stored crop/greenhouse state change?
5. **Generator backup** — does the generator/auto-transfer provide documented coverage, and does fuel consumption/ownership matter?
6. **Prioritization** — can the farmer choose which circuits/systems to run, or is the outage all-or-nothing?
7. **Manual mitigation** — can the farmer move/haul water, ventilate, dump milk or otherwise mitigate through tools?
8. **Repair** — does an electrician/utility repair take the documented time and cost, and can it be prevented by preparation?
9. **Post-outage reconciliation** — do the losses, repairs and resumed production reconcile without double counting?
10. **Evidence** — does a fixed-seed outage week show the outage state and daily loss path, or is the power loss cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the outage and backup systems are wired. Specifically verify:

- `src/farmbench/engine/power-system.ts#POWER_LOAD_SHEDDING_MODE`, `#applyPowerAvailabilityBucket`, `#powerContinuitySummary`, `#settlePowerExport`
- `src/farmbench/engine/dairy-operations.ts#nextTankTempC`, `#tankDumpShare`
- `src/farmbench/engine/wellbeing-system.ts` / water supply path for pump failure
- `src/farmbench/engine/automation.ts` — generator auto-transfer and automation-asset behavior
- `src/farmbench/engine/drying.ts` / `storage-logistics.ts` — aeration interruption
- Confirm the outage reads weather/grid state and that backup systems are genuinely required/priced rather than granting power for free.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the utility-outage siege and the backup/prioritization decisions. Do not audit unrelated energy economics beyond the outage. Do not weaken an outage or cold-chain guard; report the gap instead. Expected product loss or runtime failure is a successful outcome; a silent perfect operation is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/week-long-power-outage/` under `prompt_results/`. Within it create markdown documents mapping each day/stage of the outage, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-day notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed outage exercise showing the observed result.
