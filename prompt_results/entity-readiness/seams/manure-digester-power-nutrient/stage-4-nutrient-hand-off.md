# Stage 4 — Nutrient hand-off

## Scope

`applyDigestate` consumes the lot and applies its N/P/K through the same `applyNutrients`
writer as any other amendment, with no second credit and no caller-supplied nutrient value.

## Public surface and registration

| Item | Value | Source |
|---|---|---|
| Tool | `apply_digestate` | `tools/registry/diversification.ts:420-457` |
| Domain / phase | `markets` / `M/A/E` | `diversification.ts:422-424` |
| Input schema | `{ action, fieldId, field_id }` | `input-schema-fallbacks.json` |
| Required args | **none** in `REQUIRED_TOOL_ARGS`; an empty call reaches the engine and
  returns `UNKNOWN_FIELD` instead of `VALIDATION_ERROR` (F9) | `tools/registry.ts:505-628` |
| Caller nutrient value | not accepted; the tool passes only `fieldId` | `diversification.ts:431-438` |

## Handler and engine trace

- Handler maps `NO_DIGESTATE_INPUT` to the registered `INVENTORY_SHORT` code, preserving
  `engineCode` (`diversification.ts:440-455`).
- Engine: `diversified-enterprises.ts#applyDigestate` (`:1822-1931`):
  - requires a live digester (`PRECONDITION_FAILED`, `enablingTool: 'build_digester'`,
    `:1827-1833`);
  - resolves the field (`UNKNOWN_FIELD`), rejects energy-use fields
    (`FIELD_IS_ENERGY_SITE`);
  - rejects a second application on the same field-day (`ALREADY_APPLIED`,
    `enablingTool: 'get_fields'`, `:1840-1852`);
  - finds the first positive-quantity `digestate` lot; none →
    `NO_DIGESTATE_INPUT` (`enablingTool: 'settle_biogas_revenue'`, `:1855-1865`);
  - `appliedKg = min(lot.quantity, max(1, round(field.acres)))` (`:1866-1869`);
  - consumes the lot proportionally (`consumeInventoryQuantity` + ledger debit
    `fertilizer` / credit `inventory`, `:1870-1895`);
  - `nitrogenKgHa = max(1, round(appliedKg × 0.075))` (`:1899`);
  - writes `soil: applyNutrients(field.soil, { nitrogenKgHa })` (`:1903`), adds organic
    residue (`residueKgHa += round(appliedKg × 0.25)`, `:1904`), and stamps
    `lastDigestateDay/YearIndex` (`:1905-1906`).

## The shared writer

`applyNutrients` (`soil.ts:690-699`) delegates to `applyNutrientFlux`, which validates the
pools and adds the applied flux into `nitrogenKgHa`, `nitrateNitrogenKgHa`, and the
matching P/K fields (`soil.ts:770-812`). Digestate reaches it as the same
`NutrientApplication` shape used by fertilizers and manure.

## Verified defects (F2 and F3, High)

1. **Nitrogen only.** The call passes only `{ nitrogenKgHa }`; P and K are absent even
   though digestate is a manure-derived coproduct with a published N/P/K profile.
2. **Field-size-dependent kg/ha.** `appliedKg` is roughly 1 kg per acre
   (`min(lot, acres)`), and `nitrogenKgHa = 0.075 × appliedKg` omits division by the
   field acreage. A 40-acre field receives `round(40×0.075) = 3` kg/ha; a 200-acre field
   receives `15` kg/ha, and a 1-acre field gets the floor of `1` kg/ha. The rate should be
   a published kg/ha independent of field size.
3. **No setback/winter gates.** `applyDigestate` does not call
   `manureSetbackCheck`, `isWithinProvisionalWinterManureBan`, or
   `manureWinterSpreadAssessment` (all in `manure-application.ts`), whereas
   `apply_manure` and finished-compost paths do. Digestate is animal-manure-derived and
   can be applied in the Dec 21–Apr 1 winter ban or inside water/well/house setbacks
   without the compliance record or efficacy cut.

## No second credit

- The lot is consumed by exact id and proportional value; a second application requires a
  remaining positive quantity.
- The soil nutrient pool receives the application once via `applyNutrients`; nothing else
  credits N for this lot.
- The ledger writes consume the inventory value; no cash is debited directly by this tool.

## Stage evidence matrix

| Gate | Expected | Observed | Evidence |
|---|---|---|---|
| Exposed | one entry, schema admits `fieldId`/`field_id` | yes; required-arg gate missing (F9) | source-verified |
| Reachable | requires digester + lot + field | yes | source-verified |
| Executed | handler → engine → `applyNutrients` | yes | source-verified |
| Effective | lot consumed, soil N changes, no caller value | yes for N; P/K absent (F2) | source-verified |
| Compliance | shared setback/winter gates | absent (F3) | source-verified |
| Observable | rejection names enabling tool | yes on missing lot; no digestate alert/status hint (F5) | source-verified |
| Durable | soil state persists into NAV/yield | yes (`applyNutrients` result in `field.soil`) | source-verified |

## Stage outcome

**Partially functional** (`source-verified`): the single nutrient writer is used and the
lot is consumed correctly, but the nutrients credited are incomplete and the rate math is
field-size dependent, and the shared manure compliance gates are skipped. Runtime probe
not performed.

