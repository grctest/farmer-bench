# Verification — grape vineyard block

## Evidence contract and limits

- **No runtime probe was authorized or performed.** No fixed-seed public-dispatcher probe, no `bun test`, `npm test`, lint, typecheck, `lat check`, full checks, build or live model provider was run. The instruction to skip the dispatcher probe was followed; **runtime behavior was not re-probed**. Every material claim is **source-verified** from current `src/farmbench/**` or **committed-artifact** from current `lat.md/**`, root `README.md` and `CHANGELOG.md`. Prior `prompt_results/**` were consulted only as historical leads.
- No source, test, catalog, config or `lat.md/` file was modified. Only this report folder was written.
- Seed `1`, ruleset `realism_v1`, opening `standard` (`F-001` 40 ac, 10,000,000¢ cash + 5,000,000¢ line), observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days; 730/1,095 days considered for multi-year claims. Seeds `2`/`3` are noise-only in `perennialBlockFactor` (`rng.ts:99-123`), but no seed-2/3 execution is claimed.

## Source-derived checks performed

| Check | Source anchor | Result |
|---|---|---|
| grape identity | `perennial-blocks.ts#PERENNIAL_PROFILES:130-145`, `#isPerennialCropId:264-266`; `schemas.ts#CROP_IDS:44-62`, `#isCatalogCropId:92-94` | grape is a block id, label `Vineyard`, absent from `CROP_IDS`; no annual crop id invented. |
| Profile facts | `perennial-blocks.ts:132-144` | 700 chill, dormancy 345–60 (wrap), thin 110–170, bearing 3, biennial 0.07, target load 70, 2,200,000¢/acre, 28,000¢ prune, 26,000¢ thin, 8,000 lb/acre @ 80¢/lb — all verified as published. |
| Training systems | `#TRAINING_SYSTEMS:234-239`, `#TRAINING_SYSTEM_FACTORS:242-252` | pergola 1.15/1.18, spur_pruned 0.96/0.92; consumed by `perennialBlockValueCents:285` and `harvestBlock:1005-1007`, not merely disclosed. |
| NAV structure id and basis | `#blockStructureId:274-276`, `#perennialBlockValueCents:279-292`, `#establishBlock:480-487`, `scoring.ts#structureNavBasisCents:430-454` | `PERENNIAL-<fieldId>`, condition 100, resale = establishment × cost factor; NAV prices full basis minus one write-down. |
| Care windows and once guards | `#inWindow:355-357`, `#careSeasonStartYear:366-374`, `#pruneBlock:524-535`, `#thinFruit:579-587` | Wrap-aware prune season; prune once per season, thin once per year; out-of-window call rejected with unchanged state. |
| Care ledger | `#applyBlockWork:612-645`, `ledger.ts#postLedgerEntry:150-...` | One balanced `labor`/cash posting per care success; no posting on rejection. |
| Yield history/biennial | `#recordBlockYield:648-688`, `#boundedYieldHistory:906-925`, `#perennialBlockFactor:1497-1505`, `MAX_BLOCK_YIELD_HISTORY=261` | History ≤4; advisory/skipped filtered from mean; **advisory can evict real history (F5)**; `boundedYieldHistory` used only in backfill. |
| Bearing gate | `#harvestBlock:977-987` | `NOT_BEARING` until age 3; age = yearIndex − establishedYearIndex + 1; no bearing/yield override in the tool schema. |
| Grade/value/settlement | `#harvestBlock:1004-1080`, `#sellPerennialFruitLot:1150-1248`, `storage-logistics.ts#consumeInventoryQuantity:873-917` | Factor→grade→book value→cash; quantity/value integer; full consumption deletes lot; retries see `NO_SUCH_LOT`. |
| Refusal/disposal | `#FRUIT_REFUSED_GRADES:295`, `#FRUIT_QUALITY_REFUSAL_CODE:298`, `#FRUIT_INSTANT_SALE_BASIS:308-312`, `#isFruitInstantSaleBasis:323-328`, `#disposePerennialFruitLot:1257-1318` | `sample` refused at sale; relabel rejected; disposed once at 2,500¢ to `losses`. |
| Lien coverage | `lender.ts#lienSaleGuard:844-849`; `perennial-blocks.ts:1182-1185,1353-1368`; `community.ts#donate:1420-1510` | Sale and removal guarded; **donation and disposal unguarded (F2)**. |
| Frost | `weather.ts#FROST_CROP_HARDINESS_C:55-83` (grape −2 at 79); `water-rights.ts:1280-1288` (grape provisional at 1284); `perennial-blocks.ts#blockWinterInjuryPctForCold:733-751`, `#winterInjuryStampedField:760-777`; `agronomy.ts:1370-1375,2082-2088`; `water-operations.ts#frostHarvestGateForField:810-842` | Live Night injury stamp with disclosure and paid prune recovery; **harvest gate has no caller (F9)**; first-cold-not-coldest (F11). |
| Disease | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1652-1677` (grape `orchard_replant` at 1675), `#rotationPathogenPressure:1722-1749`, `#perennialBlockHealthFactor:2591-2597`; `perennial-blocks.ts#recordBlockDiseasePressure:790-812`, `#orchardReplantSuccessorPressure:819-846`, `#removeBlock:1391-1416` | Replant succession path live but base case zero; **no live disease writer / no in-season spread (F3)**. |
| Nightly wear / repair | `finance/structure-wear-night.ts#structuresWearNight:15-32` (caller `finance-system.ts:161`); `machinery-repair.ts#repair_structure:508-561` | 0.5 condition/month on all structures; block structure cannot be repaired (F8). |
| Observation | `perennial-blocks.ts#perennialBlockAlerts:1648-1785`, `#perennialBlockView:1524-1602`; `tools/registry/perennial-blocks.ts:619-705`; `observe-views.ts:5049`; `observe-alerts.ts:3904` | Alerts fan into `buildObservation` and status; **nextTool can be out of window (F12)**; payback alert has no enabling tool (F16). |
| Owner-hour cap | `tools/registry/perennial-blocks.ts#PERENNIAL_OWNER_HOURS:31-33`, `#perennialCapacityGate:42-64`, `#chargePerennialHours:67-87`; `labor.ts#OWNER_OPERATOR_BANDS:522-523`, `labour.json max_hours_per_day:12` | 4/2/2/3/2 hours per action; cap 12; advisory-only if the `wellbeing` seam is absent. |
| Tool registration/dry-run | `tools/registry.ts:89,159,235-253`; `tools/dry-run.ts:27-78`; `tools/registry/perennial-blocks.ts:138-707` | Perennial entries registered in `TOOL_REGISTRY`, phase M/A/E and `*` reads; `dry_run` preview supported generically. |
| Affordability | `perennial-blocks.ts:435-438`; `scenario.ts:82-83,708-710`; `run-modes/modes.json` | 88,000,000¢ vs 15,000,000¢; every difficulty tier ≤10,000,000¢ → `INSUFFICIENT_FUNDS` (F1). |

## Arithmetic assertions (source-derived, integer cents)

- Bearing factor at 1 acre, open_center, year 2, clean care: `0.25 + 3/(3×1.5) = 0.9167`; with mean noise ×0.985 ⇒ ≈0.903 → US No. 1. Quantity `round(1×8000×0.903×1.0) = 7,224 lb`; value `round(7224×80×1.0) = 577,920¢`.
- Missed prune: additional ×0.85 ⇒ 0.7792×0.985 ≈ 0.767 → US No. 2 (×0.85), ≈6,140 lb, ≈417,520¢; ~160,400¢ value loss with no ledger entry for the omission.
- Overload at load 100: `1 − min(0.25, 30×0.005) = 0.85`; the 0.25 cap cannot bind because the tool validates ≤100.
- Biennial: history `[0.6,0.9]` → last 0.9 > mean 0.75 → ×0.93; advisory/skipped entries excluded by the filter at 1497-1499.
- Frost: −5 °C vs −2 °C hardiness → 3 °C × 25 = 75% injury → `×(1−0.5) = ×0.5`; prune clears the stamp once.
- Structure wear: 0.5 condition/month → 94 after 12 months; resale from full basis 2,200,000¢ → 2,068,000¢; removal credits equipment only that amount, stranding 132,000¢ (F7).
- Refused lot NAV: 1 acre at clamp 0.6 → `8000×0.6×80×0.65 = 249,600¢` counted in NAV until 2,500¢ disposal (F6).

## Replay and year-boundary assertions

- Duplicate care in the same prune season / thin year → `PRECONDITION_FAILED`, state and ledger unchanged.
- Duplicate `harvest_perennial_block` in one year → `ALREADY_HARVESTED` (field year mark) or `DUPLICATE_LOT`→`PRECONDITION_FAILED` (lot id); no second lot or yield record.
- Duplicate `sell_perennial_fruit`/disposal → `NO_SUCH_LOT` after full consumption; no second cash or loss posting.
- Duplicate `remove_perennial_block` → `UNKNOWN_STRUCTURE`/`NO_PERENNIAL_BLOCK`; no second salvage posting.
- Day 365 (year 0) and day 730 (year 1): grape age 1 then 2 → `NOT_BEARING`; no reset of care stamps, history, age, condition or unharvested status; structure resale only decays via monthly wear; first bearing opportunity is day 731+ (year 2). `PERENNIAL_RUN_HORIZON_YEARS = 1`.
- Advisory record cannot consume the real harvest record (`recordBlockYield:660-671` advisory-collision rule), but can evict real history via slice (F5) — asserted as a defect, not verified at runtime.

## Historical reconciliation

- Prior folder `prompt_results/consequences/crops/grape-vineyard/` was read after current source derivation. All prior F1–F19 remain open in current source; none was resolved by a later commit. The prior "Resolved as no-defect" training cost factor remains no-defect. Full mapping is in `findings-and-fixes.md#Resolved since prior audit`.
- No claim from `plans/`, `deferred/` or old prompt prose was used to establish current status.

## Overall verification result

**Source-verified, not runtime-probed.** The vineyard block is a real, registered, stateful engine entity with live care, harvest, sale, refusal, disposal, removal and observation paths, but 19 named findings (one Critical, two High, ten Medium, six Low) prevent a "Fully functional" verdict. Economic monetisation inside 365/730 days is source-impossible and the canonical opening cannot afford establishment; both are disclosed by status tools. Overall verdict: **Partially functional**, with technical support **Partial** and economic result **Not functional inside the scored horizon**.
