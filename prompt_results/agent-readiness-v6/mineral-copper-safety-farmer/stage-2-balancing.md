# Stage 2 — Balancing

## Stage verdict

Partially functional. `manage_livestock action=minerals` debits a real inventory lot, credits health and runs the Night balancing dose, but the caller chooses which deficiency flags a dose clears (default `all`), so clearance is not state-derived (source-verified; runtime not re-probed).

## Scope

Trace `manage_livestock action=minerals` and its aliases: `inventoryLotId`, positive `quantityKg`, accepted `mineral-mix`/`sheep-mineral`, inventory debit, `clearDeficiencies` behavior, health change and Night reserve consumption.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_livestock` via `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, phase `M/A/E`; `minerals` action in `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups` action table. | source-verified |
| Provider schema / fallback / aliases | Fallback admits `inventoryLotId`, `quantityKg`, `clearDeficiencies`/`clear_deficiencies`; aliases mirror `lot_id`, `quantity`, snake_case clear flag. | source-verified |
| Dispatcher validation | `validateToolArgs`; unknown lot/wrong product/unit → `INSUFFICIENT_INVENTORY`; non-positive or over-lot quantity → `VALIDATION_ERROR`. | source-verified |
| Handler | `mineralsFollowup` (:483-661): lot lookup, `mineralProductId` allowlist, inventory debit, `cleared` from caller `clearDeficiencies` or `['all']`, `supplementMinerals`, copper assessment, chain-audit evidence. | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-nutrition.ts#supplementMinerals` (:181-210) adds inventory, stamps supplement day, removes cleared flags, +0.5 health; `#applyMineralTick` (:106-138) consumes daily need Nightly and clears the oldest real flag when cover ≥2 days. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts:238` runs `applyMineralTick` on Night ticks. | source-verified |
| Persisted state / invariants | `herd.minerals`, inventory lots; `assertStateInvariants` safe-integer quantities and cash/ledger. | source-verified |
| Observation | `manage_livestock` result includes `minerals`, `balance`, `inventoryKg`, `deficiencyFlags`; `assess_mineral_status` readback. | source-verified |
| Ledger / NAV / scoring | Mineral lot value moves from inventory to herd reserve; no cash posting at dosing; herd value via `livestockNavValueCents`. | source-verified |

## Positive path

A sheep herd is dosed from a `sheep-mineral` kg lot; inventory and value fall, health rises, and the Night tick consumes the reserve while clearing a real flag once cover is sufficient.

## Negative / guard path

Unknown/non-kg lot or wrong product → `INSUFFICIENT_INVENTORY`; fractional/over-lot quantity → `VALIDATION_ERROR`; cattle mineral on sheep commits but books copper toxicity (stage 4), not a refusal.

## Citations

`src/farmbench/tools/livestock/registry-livestock-followups.ts:483-661`; `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup` (:483-661) calls `src/farmbench/engine/livestock-nutrition.ts#supplementMinerals`, `#applyMineralTick`, `#mineralBalancingDose`; `src/farmbench/engine/livestock-tick.ts:238`.

## Stage findings

- **MN-02 — Medium:** `cleared` is taken from caller `clearDeficiencies` (default `['all']`) at `:539-543`; `supplementMinerals` then removes those flags regardless of dose size or state-backed need.
