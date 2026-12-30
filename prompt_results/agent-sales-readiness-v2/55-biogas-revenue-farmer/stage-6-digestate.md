# Stage 6 — Digestate

Question: does `applyDigestate` change soil nutrient state?

## Source trace (`source-verified`)

`applyDigestate` (`src/farmbench/engine/diversified-enterprises.ts`, line 1822;
tool `apply_digestate` at `src/farmbench/tools/registry/diversification.ts`,
line 420):

- Requires an installed digester (`PRECONDITION_FAILED`), a real field
  (`UNKNOWN_FIELD`), a non-energy field (`FIELD_IS_ENERGY_SITE`), and a positive
  `digestate` inventory lot (engine code `NO_DIGESTATE_INPUT`, mapped to the
  registered tool code `INVENTORY_SHORT` at the registry boundary).
- Once-per-field-per-day guard via `lastDigestateDay`/`lastDigestateYearIndex`
  (`ALREADY_APPLIED` with `enablingTool: get_fields`).
- Applied mass is engine-derived: `min(lot.quantity, max(1, round(field.acres)))`
  — a caller cannot choose the rate.
- Writes real soil state: `applyNutrients(field.soil, { nitrogenKgHa })` with
  `nitrogenKgHa = max(1, round(appliedKg * 0.075))`, plus
  `residueKgHa += round(appliedKg * 0.25)`, and consumes the lot through
  `consumeInventoryQuantity` with a balanced `fertilizer`/`inventory` entry.
- Digestate is not sellable: `byproductSaleGate` (`diversified-enterprises.ts`,
  line 332) refuses it at owned sale settlement paths
  (`src/farmbench/tools/settlement-guard.ts`, `market-channels.ts`,
  `markets-specialty.ts`, `market-system.ts`).

## Probe (`runtime-probed`, seed 1)

| Step | Result |
|---|---|
| `apply_digestate` before settling (no lot) | `INVENTORY_SHORT` `{enablingTool: "settle_biogas_revenue", engineCode: "NO_DIGESTATE_INPUT"}` |
| `settle_biogas_revenue` then `apply_digestate {fieldId: "F-001"}` (40 ac) | `OK`, `digestateKg: 40`, `consumedValueCents: 80`, `nitrogenKgHa: 3` |
| field soil N | `95 → 98 kg/ha` (`+3`); `nitrateNitrogenKgHa 55 → 58` |
| residue | absent → `10 kg/ha` |
| same-day replay | `ALREADY_APPLIED` |
| next-day apply | `OK` again (`40 kg`, `+3 N`) |
| caller args `kg: 999999`, `nitrogenKgHa: 9999` | schema accepted, **ignored**: applied 40 kg / 3 kg N |

## Verdict

**Real but economically negligible.** The soil path is genuinely mutated (not a
notice), guarded once per field-day, and the rate is engine-derived. However
the published constants make the effect tiny: `DIGESTATE_KG_PER_HEAD_PER_SEASON = 10`
and the per-call cap of 1 kg per acre means a 110-head digester produces 1,100
kg and each 40-acre application adds only 3 kg N/ha (~2.7 lb/ac) against a
~95 kg/ha baseline. The whole lot needs 28 field-days to apply. It also does
not reduce the herd's own manure pool, so the "returned to soil" loop adds N
without subtracting it from manure.

## Fix

- Raise `DIGESTATE_KG_PER_HEAD_PER_SEASON` to a physical order of magnitude
  (multiples of 100 kg/head/season) or apply the whole lot to the field in one
  call; give `applyDigestate` a `rateKgPerAcre` bounded by the same engine
  constants so an agent can apply a meaningful dose.
- Debit the matching manure pool (see stage 3) so the nutrient return is a
  transfer, not a creation.
