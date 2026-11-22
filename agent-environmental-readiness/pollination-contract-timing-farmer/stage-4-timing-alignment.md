# Stage 4 — Timing alignment

This is the stage the persona lives or dies on, and it is where the model breaks. `stageForGdd` gives a genuine `flowering` stage, and the crop-yield benefit is correctly gated on it — but **contract settlement never consults flowering and never checks that the rental window overlapped it**. The overlap test the prompt asks about does not exist anywhere in the codebase.

## What works

- `stageForGdd(gdd, target)` (`src/farmbench/engine/phenology.ts:211-225`) returns `planted`, `emergence`, `vegetative`, `flowering` (`fraction < 0.7` and `>= 0.5`, `:222`), `grain_fill`, or `mature`; `failed` is a separate kill state (`:6-13`). It is called every tick by `advanceCropStandTick` (`:294`), so `field.cropStand.stage` is live state. [[lat.md/crops#Crop development]]
- The **crop-yield** pollination benefit is correctly flowering-gated: `createAgronomySystem` computes `pollination` only when `field.cropStand?.stage === 'flowering'` (`src/farmbench/engine/agronomy.ts:731-744`), otherwise `1`; the result is folded into daily quality via `pollinationFactor` (`:1172`) and reaches harvest through `phenology.ts:312-333`. So GDD-driven bloom genuinely matters for yield.
- The agent can read both sides manually: `get_field_status` publishes `stage` (`observe.ts:685`) and `manage_bees inspect_contracts` publishes `startDay`/`endDay` (`registry-apiary-contracts.ts:88-94`). A sufficiently careful agent can compare them by reasoning, even though nothing computes the overlap for it.

## What is broken or missing for an AI agent

- **Settlement ignores `stageForGdd` entirely.** `createApiarySystem`'s contract settlement (`src/farmbench/engine/bees.ts:964-1020`) never imports or calls `stageForGdd`, never reads `field.cropStand.stage`, and never tests whether `startDay`/`endDay` overlapped a flowering interval. A search for `stage` in `bees.ts` finds only an unrelated `ApiaryChainAuditRecordState.stage` at `:115`. [[lat.md/livestock#Apiary]]
- **Full fee pays for non-flowering crops.** `deliveredColonyIds` (`bees.ts:973-989`) requires only: a seam `fieldId` (`:974-975`), a field with `cropStand !== undefined` (`:980`), `pollinationSensitivity(cropId) > 0` (`:981`), and a live colony (`:982-987`). A `vegetative`, `mature`, or even `failed` stand with a pollination-sensitive crop id satisfies all four. The full-fee branch (`:991-993`) then pays `feeCentsPerHive × fulfilledColonies`.
- **The rental window is not part of "delivery".** The window is used only to reserve colonies during `[startDay, endDay]` (`bees.ts:620-624` via `activePollinationContractColonyIds`) and to decide *when* settlement fires (`day >= endDay`, `:968`). Whether the crop was actually blooming on those days is never checked. A crop that flowers entirely outside the window still settles at full fee if a stand exists on the settlement night.
- **The bloom signals that do exist are static decoys.** `apiaryBloomActive` (`bees.ts:390-400`) uses `APIARY_BLOOM_CALENDAR` calendar windows and only feeds a low-severity alert (`:525-532`); `bloomBonusForField` (`apiary-quality.ts:419-458`) uses a static `BLOOM_CROPS` list plus `hasStand` and only scales honey nectar (`bees.ts:720-743`). Neither is consulted at settlement.
- **Cropping the wrong thing is free.** `pollinationSensitivity` returns `0` for `corn` (table at `bees.ts` around `:365-378`; asserted by `tests/unit/engine/bees.test.ts:106-109`), so an agent could plant a sensitive crop purely as a settlement prop; the persona's "crop fields only as targets" scope makes this the dominant strategy rather than bloom timing.

## How to fix

- In `createApiarySystem`'s settlement, replace the delivery predicate with one that requires `field.cropStand.stage === 'flowering'` **on at least one day inside `[startDay, endDay]`**. Persist a per-contract `bloomOverlapDays` accumulator in the apiary tick (or read a field-level flowering-window record) and gate `fulfilledColonies` on it.
- Reuse `stageForGdd` (`phenology.ts:211-225`) rather than duplicating the fraction thresholds; link the module from `bees.ts`.
- Align offer generation (stage 2) with the same flowering-window source so the rental window is derived from the crop, not the nectar calendar.
- Add a seeded integration test: a colony briefed to a `vegetative` corn/alfalfa stand with an overlapping `[60,240]` window must settle at the booking fee, while one whose stand is `flowering` during the window settles at full fee. [[lat.md/testing#Tests]]

## Evidence

Source-verified: `phenology.ts:6-13,211-225,294`; `agronomy.ts:731-744,1172`; `bees.ts:115,123-137,390-400,525-532,620-624,720-743,964-1020`; `apiary-quality.ts:419-458`; `observe.ts:685`; `tests/unit/engine/bees.test.ts:106-109`.
