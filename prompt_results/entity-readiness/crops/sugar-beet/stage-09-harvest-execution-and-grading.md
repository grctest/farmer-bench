# Stage 09 — Harvest execution and quality grading

**Verdict: Functional (source-side)** — the scoped lifter gate, tare quantity cut, grade and storability persist; the >1 half of the value-factor band is unreachable (F-02).

## Evidence matrix

| Gate | Verification | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `harvest_field` (whole-field and zone) exposed; `beet_defoliator_lifter` is the only harvest implement scoped to `sugar_beet` | `tools/registry/field-work.ts`, `catalog/data/equipment.json:891` | source-verified |
| Reachable | A generic combine bound to a sugar-beet harvest is refused (`IMPLEMENT_INCOMPATIBLE`); activation requires an owned scoped lifter; `machineCapabilityVerdict` repeats the check | `tools/registry-work-order-harvest.ts:365-395`, `tools/registry-work-order-activation.ts:1400-1640`, `engine/scheduler/machine-capability.ts:1040-1070` | source-verified |
| Executed | `harvestToInventory` mints an integer-tonne lot (`yieldUnit` = `t`), `valueCents = quantity × valueCentsPerUnit`, saves storage quality; `sugarBeetQuality` produces sugar/tare/grade/value factor; tare cuts yield (`quantityFactor = 1 - tarePct/100`) | `engine/harvest.ts:828-980`, `engine/crop-quality.ts:1043-1073`, `engine/crop-completion-harvest.ts:1492-1560` | source-verified |
| Effective | Grade is `US No. 1` (≥16% sugar, ≤10% tare), `US No. 2` (≥14%, ≤14%), else `sample`; value factor `1 + (sugar−16.5)×0.03 − max(0,tare−6)×0.006` clamped 0.75–1.2; persists in `storageQuality` and `lot.grade` | `engine/crop-quality.ts:278-380`, `engine/crop-completion-harvest.ts:1552,1691` | source-verified |
| Effective | Excess N and soil water move sugar/tare; stone dock and grading factor reach the lot; nutrient export reconciles the soil pool; a rejected harvest does not mint inventory (refusal happens before `harvestToInventory`) | `engine/crop-completion-harvest.ts:908,995`, `engine/crop-quality.ts:345` | source-verified |
| Observable | Pre-harvest: `get_field_status` publishes `sugarBeetQuality` (sugar/tare/grade/valueFactor) and the harvest window; post-harvest: `get_inventory`/`get_storage_status` publish grade and storage quality | `tools/registry/observability.ts:1030-1047`, `tools/registry/storage.ts#get_storage_status` | source-verified |
| Settled | Harvest posts harvest cost and creates the lot once; `assertStateInvariants` validates lot quantity/value/grade/storageQuality | `engine/crop-completion-harvest.ts`, `engine/state/invariants-sensing-marketing-water.ts` | source-verified |

## Trace notes

- Integer tonnes: `harvestToInventory` rounds the harvested quantity and rejects unsafe integers; `valueCents` is a safe integer.
- `valueCentsPerUnit` uses the full `settledValueFactor` (sugar value factor × contract factor × grading × frost ...), but that factor is **not persisted on the lot** (`settledValueFactor` never written), so the sale path cannot see a factor above the grade quote (F-02).
- A path that bypasses the lifter binding is priced at 6% `lifterBreakagePct` in settlement (`crop-completion-harvest.ts:1349`); through the public tool surface the binding gate refuses first, so this fallback is effectively dead.

## Relevant findings

- F-02 (High): `settledValueFactor` is not stamped on the lot; the sugar-beet value factor >1 cannot lift the payable price at any outlet.
