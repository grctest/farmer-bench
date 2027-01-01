# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. Fixed-seed dispatcher probes were run at seed `1` (`bun 1.5.0`, repo `package.json` pins `bun@1.3.14`) with `createRun` → `createSession` → `invokeTool`. No live model provider was invoked.

## Environment and seed-1 opening state

| Fact | Value |
|---|---|
| Seed | `1` |
| Opening cash | `10,000,000` cents |
| Opening NAV (`navSnapshot`) | `22,137,700` cents |
| Catalog hash | `052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822` |
| Fields | one field `F-001`, 40 acres |
| Session read-only state hash | `05f4e207cc50c37cb50d3d7670b796df3d6a253896de6602945275403f490c29` |

## Runtime probe matrix (seed 1)

| # | Call | Args (abridged) | Code | ok | NAV before → after | State changed? |
|---|---|---|---|---|---|---|
| 1 | `get_perennial_profiles` | `{}` | `OK` | true | `22,137,700` → `22,137,700` | no (read-only) |
| 2 | `establish_perennial_block` | `cropId: 'olive'` | `UNKNOWN_PRODUCT` | false | `22,137,700` → `22,137,700` | no (same state ref) |
| 3 | `establish_perennial_block` | `cropId: 'apple'`, `bearingAgeYears: 1`, `fixedCostCentsPerAcre: 1`, `yieldLbPerAcreAtBearing: 99999` | `VALIDATION_ERROR` | false | unchanged | no |
| 4 | `establish_perennial_block` | `cropId: 'apple'`, `trainingSystem: 'open_center'` | `INSUFFICIENT_CASH` | false | unchanged | no |
| 5 | `get_perennial_status` | `{ yearsToBearing: 0 }` | `VALIDATION_ERROR` | false | unchanged | no |
| 6 | `get_perennial_status` | on constructed apple block (`F-001`) | `OK` (`yearsToBearing: 3`, `paybackBeyondHorizon: true`) | true | `22,137,700` | n/a (constructed state) |
| 7 | `harvest_perennial_block` | constructed apple block | `NOT_BEARING` | false | unchanged | no |
| 8 | `harvest_perennial_block` | no block | `NO_PERENNIAL_BLOCK` | false | unchanged | no |
| 9 | `get_fish_pond_status` | `{}` | `OK` (`centsPerLb: 500`, `source: 'catalog'`, `constantId: 'fish-cents-per-lb'`) | true | unchanged | no |
| 10 | `sell_fish` | `{ quantityLb: 10 }` (lot valued 500 c/lb, grade A) | `OK` (`revenueCents: 5000`) | true | `22,137,700` → `22,187,700` | yes (sale) |
| 11 | `sell_fish` | `{ quantityLb: 10, priceCentsPerLb: 99999, priceCents: 99999, pricePerLb: 99999 }` | `VALIDATION_ERROR` (`ignoredArgs: ['priceCents']`) | false | unchanged | no |
| 12 | `get_input_market` | `{}` | `OK` (`refugeTerms.requiredRefugePct: 0.2`, `enablingTool: 'order_input'`) | true | unchanged | no |
| 13 | `order_input` (refuge contract) | `product: 'seed-corn'`, no refuge args | `REFUGE_REQUIRED` | false | `22,137,700` → `22,137,700` | no |
| 14 | `order_input` (refuge contract) | `refugeAcres: 5`, `refugeTotalAcres: 100` | `REFUGE_SHORTFALL` | false | unchanged | no |
| 15 | `order_input` (refuge contract) | `refugeAcres: 20`, `refugeTotalAcres: 100` | `PARTIAL_FILL` | true | `22,137,700` → `22,137,700` | yes (`specialtyIdentity.refugeAcres: 20`) |
| 16 | `order_input` (refuge contract, after #15) | `refugeAcres: 5`, `refugeTotalAcres: 100` | `PARTIAL_FILL` | true | unchanged | yes (received because persisted max is 20 — see F4) |
| 17 | `order_input` | `product: 'seed-olive'` | `NOT_FOUND` (`rawCode: UNKNOWN_ID`) | false | unchanged | no |
| 18 | `no_such_tool_xyz` | `{}` | `NOT_FOUND` (`rawCode: UNKNOWN_TOOL`) | false | unchanged | no |
| 19 | `get_fixed_cost_calibration` | `{}` | `NOT_FOUND` (`rawCode: UNKNOWN_TOOL`) | false | unchanged | no |

Notes:

- Rejections returned the same session state object (identity comparison), and NAV was unchanged before/after.
- The constructed-block probes (#6–#8) use a state built with `buildStartingState` plus an inline `perennialBlock` record (the same shape the unit suite uses) because seed-1 opening cash cannot afford any published profile (cheapest is strawberry at `600,000` c/acre × 40 acres = `24,000,000` c, above the `10,000,000` c opening cash). This is recorded as an informational note F5.
- The `sell_fish` NAV fields in the probe reflect the cash settle (`22,137,700` opening + `5,000` sale).
- `order_input` returned `PARTIAL_FILL` (90 of 100 seeds, supplier stock) rather than `OK`; the gate check is what matters here, and the order was accepted only after adequate refuge.

## Source anchors resolved (source-verified)

| Anchor | File | Symbol present | Notes |
|---|---|---|---|
| `PERENNIAL_RUN_HORIZON_YEARS` | `src/farmbench/engine/perennial-blocks.ts:109` | yes | `Math.ceil(DAYS_PER_CROP_YEAR / 365)` = 1 |
| `PERENNIAL_PROFILES` | `src/farmbench/engine/perennial-blocks.ts:112` | yes | bearing ages 4/3/3/5/1 |
| `FAST_BEARING_PERENNIAL_PROVISIONAL` | `src/farmbench/engine/perennial-blocks.ts:205` | yes | strawberry provisional band |
| `perennialBlockView` | `src/farmbench/engine/perennial-blocks.ts:1523` | yes | returns undefined for missing profile |
| `harvestBlock` | `src/farmbench/engine/perennial-blocks.ts:961` | yes | `NOT_BEARING` gate at line 980 |
| `establishBlock` | `src/farmbench/engine/perennial-blocks.ts:397` | yes | `UNKNOWN_PRODUCT` for unknown profile |
| `establish_perennial_block` tool | `src/farmbench/tools/registry/perennial-blocks.ts:144` | yes | closed schema; no bearing/fixed-cost/yield args |
| `get_perennial_profiles` tool | `src/farmbench/tools/registry/perennial-blocks.ts:582` | yes | publishes profile table |
| `get_perennial_status` tool | `src/farmbench/tools/registry/perennial-blocks.ts:639` | yes | `yearsToBearing: null` for unknown profile |
| `catalogFishCentsPerLb` | `src/farmbench/engine/animal-enterprises.ts:75` | yes | reads `PROVISIONAL_REGISTER` row |
| `FISH_CENTS_PER_LB` | `src/farmbench/engine/animal-enterprises.ts:91` | yes | `catalogFishCentsPerLb() ?? 500` |
| `fishProvisionalPrice` | `src/farmbench/engine/animal-enterprises.ts:107` | yes | tags `catalog` / `provisional` |
| `sellFish` | `src/farmbench/engine/animal-enterprises.ts:1642` | yes | no caller price parameter |
| `fish-cents-per-lb` row | `src/farmbench/catalog/provisional.ts:892` | yes | value `500`, tolerance 15 |
| `REQUIRED_REFUGE_PCT` | `src/farmbench/engine/input-market.ts:1157` | yes | `0.2` |
| `refugeOrderGate` | `src/farmbench/engine/input-market.ts:1252` | yes | fail-closed gate |
| `persistedRefugeAcres` | `src/farmbench/engine/input-market.ts:1207` | yes | chooses max over inventory/scheduled/fields |
| `refugeComplianceMet` | `src/farmbench/engine/specialty-contracts.ts:425` | yes | `refugeAc / totalAc >= requiredPct` |
| refuge args on `order_input` | `src/farmbench/tools/registry/inputs.ts:291-340` | yes | attestation read and persisted (409-412) |
| `NOT_BEARING` / `NO_PERENNIAL_BLOCK` / `UNKNOWN_PRODUCT` / `REFUGE_REQUIRED` / `REFUGE_SHORTFALL` | `src/farmbench/tools/tool-codes.ts:279,282,455,385,386` | yes | registered result codes |

## Doc anchors resolved (doc-verified)

- `lat.md/marketing-channels.md#Fish price catalog authority` (line 153)
- `lat.md/marketing-channels.md#Input market read extras#In-transit exposure and refuge terms` (line 123)
- `lat.md/crops.md#Orchard and perennial husbandry` (line 142) and `#Block profiles and paid care` (line 154)
- `lat.md/validity.md#Publication and validity#Authority evidence` (line 81)
- `lat.md/design-decisions.md#Evidence over claims` (line 57)
- `lat.md/scoring.md#NAV and outcomes` (line 9)

All resolved in the current tree.

## Score-effect summary

| Path | Cash effect | NAV effect |
|---|---|---|
| Rejected perennial establishment / harvest (`UNKNOWN_PRODUCT`, `NOT_BEARING`, `NO_PERENNIAL_BLOCK`) | 0 | 0; state identity unchanged |
| Caller bearing/fixed-cost/yield overrides (`VALIDATION_ERROR`) | 0 | 0; state identity unchanged |
| `sell_fish` (10 lb at 500 c/lb) | `+5,000` c | `+5,000` c (cash settle), catalog price used |
| `sell_fish` caller price override (`VALIDATION_ERROR`) | 0 | 0 |
| `order_input` refuge rejection (`REFUGE_REQUIRED` / `REFUGE_SHORTFALL`) | 0 | 0 |
| `order_input` adequate refuge accepted | `-81` c prepaid deposit / inventory in transit | 0 (cash ↔ asset swap) |
| `get_fixed_cost_calibration` / unknown tool (`NOT_FOUND`) | 0 | 0 |

No hidden cash or NAV credit was produced by any refusal or by any requested seam.

## Implementation re-verification (2026-12-31)

Fixed-seed runtime probes and targeted checks were re-run against the post-fix tree.

### Commands and results

| Command | Result |
|---|---|
| `bunx biome check src/farmbench/core/errors.ts src/farmbench/tools/tool-codes.ts src/farmbench/engine/animal-enterprises.ts src/farmbench/tools/registry/perennial-blocks.ts src/farmbench/engine/input-market.ts src/farmbench/tools/registry-work-order-planting.ts tests/unit/animal-fixes-critical.test.ts tests/unit/engine/perennial-blocks.test.ts tests/unit/w4-inputs.test.ts tests/strict-policy-gates.test.ts` | PASS (0 errors; 1 pre-existing `noShadow` warning) |
| `bun test tests/unit/animal-fixes-critical.test.ts` | PASS (7 pass, 0 fail) |
| `bun test tests/unit/engine/perennial-blocks.test.ts` | PASS (14 pass, 0 fail) |
| `bun test tests/unit/w4-inputs.test.ts -t "refuge"` | PASS (7 pass, 0 fail; the unfiltered file has 2 pre-existing unrelated failures in sale routing / limit orders) |
| `bun test tests/strict-policy-gates.test.ts -t "refuge"` | PASS (1 pass, 0 fail) |
| `bun test tests/unit/engine/animal-enterprises-fish-grade.test.ts` | PASS (4 pass, 0 fail) |
| `bun test tests/unit/tools/p0-specialty-gates-integrity.test.ts` | PASS (6 pass, 0 fail) |
| `bun test tests/unit/w1-inputs-validation.test.ts` | PASS (3 pass, 0 fail) |
| `bun test tests/unit/engine/specialty-input-depth.test.ts` | PASS (10 pass, 0 fail) |
| `bunx lat check` | 267 pre-existing errors; none introduced by the edited `lat.md/marketing-channels.md` or `lat.md/crops.md` sections |
| Fixed-seed boundary probe (`/tmp/probe-boundary.ts`) | PASS — see below |

### Boundary probe results (seed 1)

| Probe | Observed |
|---|---|
| `fishProvisionalPrice()` | `{ centsPerLb: 500, source: 'catalog', constantId: 'fish-cents-per-lb' }` |
| `get_fish_pond_status` with the `fish-cents-per-lb` row removed | `CATALOG_UNAVAILABLE` (no numeric fallback) |
| `order_input` refuge contract, no refuge args | `REFUGE_REQUIRED` |
| `order_input` refuge contract, `20/100` | `PARTIAL_FILL` (accepted, attested) |
| `order_input` refuge contract, then `5/100` | `REFUGE_SHORTFALL` (no longer admitted by a stale max) |
| `establish_perennial_block` crop `olive` | `UNKNOWN_PRODUCT` |
| `get_perennial_profiles` | `OK` (published profiles) |
| `get_perennial_status` on a stored block with unknown `cropId: 'olive'` (tool-level) | `profileKnown: false`, `yearsToBearing: null`, `paybackBeyondHorizon: true`, unknown-profile warning |

### Score-effect check

All refusals above remain zero cash and zero NAV change; the only positive cash effect is the catalog-priced `sell_fish` settlement already recorded in the original audit.
