# Prompt: The pre-season implement and field-setup farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-week lifecycle: before planting, a farmer cleans and prepares equipment, commissions field microclimate surveys, records the field setback distances and cancels a machine order that has not yet been delivered**. The purpose is to find out whether this pre-season setup surface is honest and feeds the season's operations — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a setup record that no later system reads is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md#Specialty contracts and identity preservation` — cleanout evidence for identity-preserved crops.
- `lat.md/machinery-labor.md#Machinery wear` and `#Acquisition and auctions` — implement condition, cleaning and machine ordering.
- `lat.md/land-water.md#Irrigation hazards and frost` — frost pockets and field microclimate.
- `lat.md/environmental-systems.md#Manure application` — distance setbacks to water/wells/houses.
- `lat.md/crop-operations.md#Field spray efficacy and over-application` — cleanout/contamination effect on efficacy.

From these documents first, understand what each pre-season setup action changes and which later decision consumes it.

## 2. Adopt the persona

Adopt the perspective of an AI agent preparing a farm before spring. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Clean the planter/combine, survey a field's microclimate, set its setbacks, and cancel an undelivered machine order (also test a delivered/in-use order). Then use the setup in the first planting/manure/spray decision to confirm the values actually matter.

## 3. Trace the multi-week loop

Walk each stage and check that the setup value is later read (not a decorative setting):

1. **Implement cleanout** — does `clean_implement` charge the paid cleanout, stamp `lastCleanoutDay`, clear contamination/refusal and change the documented later emergence/settlement evidence?
2. **Microclimate survey** — does `set_field_microclimate` charge the survey fee (once/day), persist the bounded profile (elevation, frost pocket, drydown, hail multiplier) and feed the frost/hail/drydown decisions?
3. **Field setbacks** — does `set_field_setbacks` persist the distances to water/well/house, default omitted values from the parcel catalog and reject a bad distance?
4. **Cancel undelivered order** — does `cancel_machine_order` reverse the loan/purchase without minting cash, refuse an in-use machine and refuse a delivered machine (naming the auction path)?
5. **Order lifecycle** — after cancellation, is the machine gone from the fleet/budget, and does the loan/ledger reconcile?
6. **Field/work decision coupling** — do the new setbacks/microclimate change a planting, manure, spray or frost-protection verdict on the same seed?
7. **One-per-day / idempotency** — repeating a survey or cleanout in the same day does not double-charge.
8. **Evidence** — does a fixed-seed pre-season exercise show each setup record changing the later outcome, or is the setup cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check that each setup action writes the field/machine state later systems read. Specifically verify:

- `src/farmbench/tools/registry/machinery-logistics.ts` — `clean_implement`; `src/farmbench/engine/machinery.ts` cleanout/`lastCleanoutDay` and fouling logic
- `src/farmbench/tools/registry/quotes.ts` — `set_field_microclimate`
- `src/farmbench/tools/registry/water.ts` — `set_field_setbacks`
- `src/farmbench/tools/registry/machinery.ts` — `cancel_machine_order`
- `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `src/farmbench/engine/community.ts#WATER_SETBACK_MIN_DISTANCE_M`
- `src/farmbench/engine/timing-curves.ts#frostKillFactor`, `#crustingStandFactor` — the microclimate/cleanout consumers
- Confirm the field profile and setbacks are persisted and read by the real decision path, not kept in the response.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on pre-season setup and its downstream decisions. Do not audit unrelated crop/machinery mechanics beyond what the setup feeds. Do not weaken a fee, distance or cleanout gate; report the gap instead.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/preseason-implement-and-field-setup/` under `prompt_results/`. Within it create markdown documents mapping each setup action to the later decision, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-action notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed pre-season exercise showing the observed result.
