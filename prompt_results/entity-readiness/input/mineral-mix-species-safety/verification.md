# Verification

Static re-verification on **2026-12-29** against the current `src/` and `lat.md/` tree. No runtime probe was executed (operator authorization absent); all runtime behaviour is marked **not re-probed**. No source, test, catalog, config or `lat.md/` file was modified.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Line |
|---|---|---|---|---|---|
| `src/farmbench/engine/livestock-nutrition.ts#COPPER_MG_PER_KG_CATTLE_MINERAL` | yes | yes | yes | 3 | 82 |
| `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning` | yes | yes | yes | 13 | 558 |
| `src/farmbench/engine/livestock-nutrition.ts#COPPER_TOXICITY_WITHDRAWAL_DAYS` | yes | yes | yes | 6 | 95 |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 13 | 494 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 | 1141 |
| `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD` | yes | yes | yes | 19 | 21 |
| `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId` | yes | yes | yes | 3 | 173 |
| `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` (added) | yes | yes | yes | 6 | 781 |
| `src/farmbench/engine/livestock-nutrition.ts#applyNightlyCopperDose` (added) | yes | yes | yes | 3 | 926 |
| `src/farmbench/engine/livestock-nutrition.ts#copperDoseStampKey` (added) | yes | yes | yes | 4 | 911 |
| `src/farmbench/engine/livestock-ration.ts#FEED_COMPOSITION_CATALOG` (added) | yes | yes | yes | 6 | 330 |

## Source files cited

- `src/farmbench/engine/calibrated-livestock.ts` — present
- `src/farmbench/engine/livestock-nutrition.ts` — present
- `src/farmbench/engine/livestock-ration.ts` — present
- `src/farmbench/engine/livestock-sale-gate.ts` — present
- `src/farmbench/engine/livestock-welfare.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/livestock-tick.ts` — present
- `src/farmbench/engine/livestock-cohorts.ts` — present
- `src/farmbench/engine/input-market.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/state/invariants-livestock.ts` — present
- `src/farmbench/tools/livestock/registry-livestock.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-followups.ts` — present
- `src/farmbench/tools/registry/inputs.ts` — present
- `src/farmbench/tools/registry/w3-read-tools.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/catalog/data/products/feed.json` — present
- `src/farmbench/catalog/data/products/manifest.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/livestock-systems.md#Nutrition and growth` | yes (line 51) |
| `lat.md/livestock-systems.md#Disease and health` | yes (line 19) |
| `lat.md/compliance-trade.md#Food safety` | yes (line 51) |
| `lat.md/catalog-domains.md#Products, markets, and finance` | yes (line 31) |

## Fixed probe configuration (recorded, not executed)

| Field | Value |
|---|---|
| Seed | `mineral-mix-species-safety-2026-12-29` |
| Ruleset | `realism_v1` |
| Opening scenario | `buildStartingState(catalog)` default: cash 10,000,000 c, layer flock `H-001`, starting lease |
| Horizon | 365 days × 4 phases (1,460 ticks) |
| Sequence (planned, unexecuted) | `buy_livestock` sheep 10 → `order_input` mineral-mix 10 kg + sheep-mineral 10 kg → advance to delivery → `manage_livestock action=minerals` mineral-mix 4 kg → observe → `manage_livestock action=sell` → `manage_livestock action=minerals` sheep-mineral 4 kg → advance 28 days → sell |

## Checks performed

- Every anchor cited by the prompt resolves in the current tree; identifiers appear beyond their declaration.
- `mineral-mix` and `sheep-mineral` ids/prices confirmed in the JSON catalog; distinct copper/species profiles confirmed in `FEED_COMPOSITION_CATALOG`.
- Species gate, dose curve, withdrawal constants and sale-gate wiring confirmed by direct source read.
- Night caller and `applyNightlyCopperDose` dedupe confirmed; `mineralsFollowup` dedupe gap confirmed (MIN-01).
- NAV path (`computeNav` → `herd.valueCents`) confirmed; write-off absence confirmed (MIN-02).
- Feed-expense gap confirmed in the minerals handler (MIN-04).
- Withdrawal `enablingTool` fallthrough confirmed (MIN-05).

## Summary

- Anchors checked: 11 (7 prompt anchors + 4 added for this pass)
- Missing anchors: 0
- Unexported anchors: 0
- `lat.md` references unresolved: 0
- Runtime probes executed: 0
- Files mutated under `src/`, `tests/`, catalogs, config or `lat.md/`: 0

---

## Post-implementation verification (2027-01-01)

Commands run against the fixed tree (narrowest relevant checks only):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/input-mineral-mix-species-safety.test.ts` | **9 pass, 0 fail** (new regression suite for MIN-01 … MIN-05) |
| `bun test tests/ration-copper-safety.test.ts tests/unit/engine/chunk-t6-copper.test.ts` | **16 pass, 0 fail** |
| `bun test tests/unit/engine/copper-herd-projection.test.ts tests/unit/entity-readiness/animals-sheep.test.ts` | **38 pass, 0 fail** |
| `bun test tests/unit/catalog/products.test.ts` | **2 pass, 1 fail** — pre-existing failure caused by other workers' uncommitted `seed.json` product additions (68 expected vs 83 present), unrelated to this report |
| `bun test tests/unit/catalog/source-register.test.ts` | **13 pass, 1 fail** — pre-existing failure (`summary.withUrl` is 0), unrelated to this report |
| `bunx biome check <9 touched files>` | 0 errors, 7 pre-existing warnings (`noShadow`) |
| `bunx tsc --noEmit` | **pass (exit 0, no diagnostics)** |

Verified behaviour by finding:

- **MIN-01** — second same-day `manage_livestock action=minerals` on a
  `mineral-mix` lot returns `OK` with `copperAlreadyDosed: true`, leaves head,
  health and cash unchanged and keeps exactly one `copperDoseStamps` entry;
  doses on consecutive days produce two stamps.
- **MIN-02** — the poison path posts a `Copper mortality write-off` posting
  whose `losses` debit equals the herd value removed; the clean path posts none.
- **MIN-03** — `feed.json` carries `copper_mg_per_kg` (160 / 0) and
  `species_scope`; overriding `mineral-mix` copper to 0 makes
  `assessCopperPoisoning` clean and `assessCopperRisk` band `none`.
- **MIN-04** — a 4 kg draw on a 100 kg / 24,000 c lot posts a 960 c `feed`
  debit and 960 c `inventory` credit with no cash movement; an over-quantity
  call (`VALIDATION_ERROR`) posts nothing.
- **MIN-05** — `WITHDRAWAL_ACTIVE`, `WITHDRAWAL_BLOCKED` and
  `COHORT_MIXED_WITHDRAWAL` resolve to `get_food_safety_status`;
  `DEADSTOCK_NOT_SALEABLE` still resolves to `husbandry_task action:dispose`.

No fixed-seed dispatcher probe was executed; the regression suite exercises the
same public `manage_livestock` / engine seams directly.
