# Verification

Static re-verification on **2026-12-29** against the current `src/` and
`lat.md/` tree. No fixed-seed public-dispatcher probe was run (not authorized),
so **no runtime-probed** claim is made in this bundle.

## Source symbol anchors

All anchors named by the prompt resolve to an exported symbol in the current
tree.

| Anchor | File | Exported | Live caller / consumer |
|---|---|---|---|
| `catalog/products.ts#ProductCatalogSchema` | present | yes | `parseProductCatalog` |
| `catalog/products.ts#loadProductCatalog` | present | yes | catalog loader |
| `catalog/schemas.ts#CROP_IDS` | present | yes | crop catalog validation |
| `engine/fertilizer.ts#isFertilizerProductId` | present | yes | fertilizer work-order path |
| `engine/fertilizer.ts#fertilizerNutrientApplication` | present | yes | fertilizer work-order path |
| `engine/soil.ts#applyNutrients` | present | yes | fertility / manure / amendment N credit |
| `engine/soil.ts#applyLime` | present | yes | lime work-order settlement |
| `engine/soil-amendments.ts#AMENDMENT_PROFILES` | present | yes | status, observation, amendment math |
| `engine/soil-amendments.ts#applySoilAmendment` | present | yes | `soil-amendments.ts` tool; `applyFinishedCompost` |
| `engine/varieties.ts#varietiesForCrop` | present | yes | variety selection (out of compost scope) |
| `engine/varieties.ts#rankVarieties` | present | yes | variety ranking (out of compost scope) |
| `catalog/seed-populations.ts#seedRateSeedsPerAcre` | present | yes | planting (out of compost scope) |
| `catalog/seed-populations.ts#seedPopulationForCrop` | present | yes | planting (out of compost scope) |
| `engine/tick.ts#runTick` | present | yes | facade tick loop |
| `engine/ledger.ts#postLedgerEntry` | present | yes | amendment + input purchase postings |
| `engine/scoring.ts#scoreFarmRun` | present | yes | NAV / terminal scoring |
| `engine/state/invariants.ts#assertStateInvariants` | present | yes | dispatcher + tick validation |
| `engine/soil.ts#nitrateLeachingKgHa` | present | yes | `updateSoilWithFlux`, observation |
| `engine/soil.ts#runoffForField` | present | yes | field weather, automation, observation |
| `engine/soil-amendments.ts#amendmentDurationDays` | present | yes | `isActiveAmendment`, N credit, observation |
| `engine/soil-amendments.ts#isActiveAmendment` | present | yes | amendment factors and alerts |
| `engine/soil-amendments.ts#amendmentAlerts` | present | yes | `observe-views.ts#buildObservationTail` |
| `engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick` | present | yes | `agronomy.ts` per-tick soil pass |

## Registry / schema verification

Read-only introspection of `exportToolSchemas()` and `findTool(...)` (no
dispatcher invocation) confirmed:

| Tool | Registered | Domain / phase | Provider-visible | Provider properties (closed) |
|---|---|---|---|---|
| `apply_soil_amendment` | 1 entry, order 24.95 (`soilAmendmentToolEntries`) | `field_work`, `M/A/E` | yes | `action, amendment_id, field_id, …` plus 4 echoed unmodelled arg families and the field_work alias set; `additionalProperties: false` |
| `get_amendment_status` | 1 entry, order 24.96 | `field_work`, `*` (read-only) | yes | `days, field_id, fromDay, limit, mode, toDay, yearIndex, zone_id, dry_run` |
| `order_input` | 1 entry, order 51 (`inputsToolEntries`) | `inputs`, `M/A/E` | yes | domain `inputs` schema (price derived from catalog/index/supplier) |

- `apply_soil_amendment` has no `available` predicate and no `prerequisite`, so
  it is reachable in every `M/A/E` state. `get_amendment_status` is readable in
  every phase.
- Dispatch validation (`validationInputSchema`) for `apply_soil_amendment` is the
  domain-wide `field_work` migration schema (2,005 properties), which admits
  price/rate/quantity keys that the handler ignores and does not echo (L-2).

## Result-code verification

| Code | Emitted by | Registered in `tools/tool-codes.ts` |
|---|---|---|
| `OK` | handler | yes |
| `UNKNOWN_FIELD` | handler | yes |
| `UNKNOWN_PRODUCT` | handler | yes |
| `RECORD_CAP_EXCEEDED` | handler | yes |
| `INSUFFICIENT_FUNDS` | handler (canonicalized to `INSUFFICIENT_CASH`) | yes |
| `OUT_OF_WINDOW` | `applySoilAmendment` → `apply_soil_amendment` | **no** (C-1) |
| `MISSING_INVENTORY` | `applySoilAmendment` when `requireInventory` | **no** (L-1, unreachable today) |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md` (Soil; Nutrients and fertilizer; Soil amendments and biologicals) | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/state-seams.md` | yes |

## Committed artifacts consulted (`committed-artifact`)

- `tests/unit/engine/soil-amendments.test.ts` — closed vocabulary, neutral
  defaults, ledger charge + record, factors, record cap, tool reachability.
- `tests/unit/tools/wave-c-regenerative.test.ts:112-131` — 730-day biochar
  duration survives the year boundary.
- `tests/unit/engine/enh-input-market-honesty.test.ts:363-448` — record
  duration/end persists across the boundary; unmodelled args echoed.
- `tests/unit/engine/agent-readiness-v2-crossfile.test.ts:69-80` — N credit is
  amortised over `persistenceDays × 4` ticks.

## Summary

- Prompt anchors checked: 22; missing: 0; unexported: 0.
- Provider schemas inspected: 3 (`apply_soil_amendment`, `get_amendment_status`,
  `order_input`).
- Unregistered handler codes found: 2 (`OUT_OF_WINDOW`, `MISSING_INVENTORY`).
- Runtime probe: not performed.

## Post-implementation verification (2027-01-01)

The two unregistered codes (`OUT_OF_WINDOW`, `MISSING_INVENTORY`) are now
registered in `src/farmbench/tools/tool-codes.ts` (closed unions, boundary,
canonical and error-code sets). The remaining findings are implemented as
recorded in the Implementation status section of
[findings-and-fixes.md](findings-and-fixes.md).

Commands and results:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/soil-amendments.test.ts` | 36 pass, 0 fail |
| `bunx biome check src/farmbench/engine/agronomy.ts src/farmbench/engine/soil-amendments.ts src/farmbench/tools/registry/soil-amendments.ts src/farmbench/tools/input-schema-fallbacks.ts tests/unit/engine/soil-amendments.test.ts` | No format errors (pre-existing lint warnings) |
| `bunx tsc --noEmit -p tsconfig.compost-check.json` | exit 0 |
| `bun test tests/unit/runner/enh-ignored-args-policy.test.ts` | 7 pass, 2 fail — pre-existing shared-tree failures from a parallel worker's edits to `tool-validation.ts`/`registry-types.ts`, unrelated to soil amendments |

Runtime probes (single-seed, no dispatcher run):
- `apply_soil_amendment {field_id:'F-001', amendment_id:'compost'}` on a
  flowering stand → `OUT_OF_WINDOW`, `status: rejected`, `harnessErrors: 0`,
  `enablingTool: get_amendment_status`.
- `apply_soil_amendment {requireInventory: true}` with no compost lot →
  `MISSING_INVENTORY`, `enablingTool: order_input`.
- `apply_soil_amendment` with `priceCents/price_cents/costCents/quantity/qty/rate/acres`
  → `VALIDATION_ERROR` with `ignoredArgs: ['priceCents','price_cents']` and all
  keys in `unsupportedArgs`.
- `applyFinishedCompost` on a 5,500 kg cured windrow → `costCents: 27,500`
  (5,500 × 5¢/kg), record `nitrogenCreditKgHa: 0`.
- Zoned vegetative corn with a wind event → zoned `physicalQuality` ratio
  `1.04` with compost and zone-soil N higher than the unamended control.

