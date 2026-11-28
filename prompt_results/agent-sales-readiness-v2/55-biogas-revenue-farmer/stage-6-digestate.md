# Stage 6: Digestate — The biogas-revenue farmer

**Stage verdict: works.** Applying digestate debits the lot and changes field soil nutrients and residue — a real state effect.

## Intent from the design docs
`lat.md/environmental-systems.md#Manure storage and valorization` describes digestate return to soil; `lat.md/crops.md#Soil` covers the nutrient state it updates.

## What the current source actually does
- **source-verified:** `src/farmbench/engine/diversified-enterprises.ts#applyDigestate:1092-1201` consumes inventory via `consumeInventoryQuantity`, posts `fertilizer debit / inventory credit`, and calls `applyNutrients(field.soil, {nitrogenKgHa})` plus a `residueKgHa` increment.
- **runtime-probed:** seed 1 `apply_digestate {fieldId:"F-001"}` -> OK, NAV +2,934, ledger fertilizer/inventory entries posted; the digestate lot quantity is reduced by the applied kg.
- **source-verified:** guards `NO_DIGESTATE_INPUT` (mapped to `INVENTORY_SHORT`), `FIELD_IS_ENERGY_SITE` and `ALREADY_APPLIED` are live at the tool boundary (`src/farmbench/tools/registry/diversification.ts:448`).

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens55c.ts`
- Seed: `1`
- Observed ledger delta: fertilizer debit = consumed lot value; soil N + appliedKg*0.075
- Source symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#applyDigestate`, `src/farmbench/tools/registry/diversification.ts#apply_digestate`, `src/farmbench/engine/soil.ts#applyNutrients`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
