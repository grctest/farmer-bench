# Prompt: The root-crop storage specialist (potatoes and sugar beets)

Audit of `prompts/scenario-prompts/24-root-crop-storage-farmer.md`. Re-derived source-first from the current tree on 2026-12-28.

## Audit header

| Item | Value |
|---|---|
| Source snapshot | Current workspace tree, 2026-12-28 |
| Seed | No seed executed; intended fixed seed for runtime probes is `--seed 1` |
| Ruleset | `standard` (`state.configId === 'standard'`, `run-modes/modes.json` tier `standard`) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`, 40 acres F-001, $100,000 cash, `buildStartingState`) |
| Horizon | 365 days / 1 crop year (`DAYS_PER_CROP_YEAR = 365`, 4 phases/day, 1,460 ticks) |
| Runtime probe | **Not performed** (no operator authorization for a fixed-seed dispatcher probe) |
| Evidence classes used | `source-verified` and `committed-artifact` (lat.md design statements) only |
| Tests / check chain / live provider | Not run (per prompt) |

## Verdict

**Partially functional** — the potato/sugar-beet loop is exposed, registered, reachable in the `standard` opening and wired through handlers → engine → Night → observation → settlement, but current source contains material defects in the value path that make the advertised root-storage economics wrong (double-counted root storage loss; unreachable sugar-beet quality premium; dead/misleading potato contract and recovery hints). Runtime behaviour was not re-probed, so no runtime success is claimed.

- Technical support: **partially functional (source-verified)**. Every stage has a live registered tool and engine path; see the seven stage reports and `findings-and-fixes.md`.
- Economic result: **not established**. No fixed-seed 365-day run was executed. Source-derived arithmetic shows only that capital is material: a full 22,000 cwt potato crop needs a ~36,667-bu-equivalent root store (~$174k at the catalog midpoint, or ~$348k via `store_root_crop`'s 2× auto-create) plus a T2 scoped potato harvester (~$35.7k used), against $100,000 opening cash. That is a financing question, not proof of persona profitability.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Root-crop tools registered, provider-visible, phase-correct | 18 relevant tools; `store_root_crop`, `build_root_storage`, `sell_spot`, `sell_direct`, `manage_storage` resolve and are admitted | source-verified |
| Root harvest quality attaches to the harvested lot | `harvestQualityOverlay` → `harvestToInventory` → `withWetHoldingClockAtHarvest` (potato/sugar beet branches) | source-verified |
| Root curing/storability reaches Night | `agronomy` Night → `advanceStoredCropQuality`; `market-system` skips root weight units to avoid a second shrink | source-verified |
| Root storage loss in settlement | **Defect F24-02**: quantity shrink + `rootStorageSettlementDock` price dock double-count cumulative `storageLossPct` | source-verified (arithmetic) |
| Sugar-beet quality premium reaches settlement | **Defect F24-05**: `settledValueFactor` write path is dead; `valueFactor > 1` is capped to the market quote | source-verified |
| Potato uncontracted sale | **Defect F24-03**: hard `NO_CONTRACT` refusal contradicts `get_crop_guide`/harvest 0.8× fallback; `enablingTool` is unregistered | source-verified |
| Prior F24-01 (`store_root_crop` caller `clampCondition`/`frostProtection`) | **Resolved in current source** — caller "protected"/`frostProtection` is ignored and only paid `manage_storage protect_clamp` sets protection | source-verified |
| Grain-only prep/drying on root lots | `manage_storage prep_bin` refuses non-bu structures; `binPrepSpoilageMultiplier` is skipped for root weight units | source-verified |
| F24-01..F24-15 findings | 3 High, 4 Medium, 7 Low, 1 resolved (F24-01) | source-verified |

## Findings ledger

| ID | Severity | Status | Summary |
|---|---|---|---|
| F24-01 | High (prior) | **Resolved** | `store_root_crop` no longer accepts a caller-protected clamp or `frostProtection:true` without a paid `protect_clamp`. |
| F24-02 | High | Open | Root storage loss is charged twice at settlement: quantity shrinks by (1−L) and the payable price is docked by (1−L) again. |
| F24-03 | High | Open | Potato without a signed buyer contract is a hard `NO_CONTRACT` sale refusal while `get_crop_guide` and the harvest path promise the 0.8× spot fallback. |
| F24-04 | Medium | Open | `sign_forward_contract` is emitted as `enablingTool` by `noContractRefusal` and observations but is not a registered tool (the real tool is `sign_marketing_contract`). |
| F24-05 | High | Open | Sugar-beet `valueFactor > 1` (high sucrose) never reaches settlement because no producer persists `settledValueFactor`; payable is capped to the grade-adjusted quote. |
| F24-06 | Medium | Open | Root recovery hints name tools that cannot recover: `deliver_to_coop` rejects all non-bu root lots, and `configure_root_store` cannot protect against frost (only `manage_storage protect_clamp` does). |
| F24-07 | Medium | Open | Root storage shrink has no ledger posting (grain Night shrink does), leaving P&L/`inventory` account and NAV unreconciled for the same event. |
| F24-08 | Medium | Open | `get_crop_guide` publishes grain-drying fields for root crops, including a false `safeStorageMoisturePct: 15.5` against 75-80% root water and a 60 C `maxDryingAirTempC`. |
| F24-09 | Low | Open | `harvestQualityOverlay`/`store_root_crop` never stamp `storageQuality.handlingClass = 'root'`; the state seam doc says it must match catalog. Consumers fall back to cropId/unit. |
| F24-10 | Low | Open | `sell_direct` echoes `saleUnit: 'bu'`/`channelUnit: 'bu'` for cwt/t root lots and compares channel capacity in cwt against a bushel-labelled counter. |
| F24-11 | Low | Open | Potato `rootHoldingDays` resolves to 11 days while `store_root_crop` defaults `clampHoldDays` from the 14-day curing window, so a normal cure emits a false `ROOT_HOLDING_WINDOW` alert. |
| F24-12 | Low | Open | `store_root_crop` auto-creates a 2× lot-capacity root store (~$348k for a full 40-acre potato crop) when none exists; a tight-fit `build_root_storage` costs ~$174k. |
| F24-13 | Low | Open | Tool-built root stores keep `condition = 100`; `rootStructureConditionFactor` has no producer that lowers it (dead decay factor). |
| F24-14 | Low | Open | `lat.md/tool-catalog.md` still says `store_root_crop` validates `clampCondition` as "protected/warm/wet/frozen" and defaults to a 14-day window; current source ignores protected and derives 5/8/14/21-day (clamped 10-30) defaults. |
| F24-15 | Low | Open | `deliveryEnforcementEnabled` returns true for the `standard` ruleset while `sell_spot`'s `hasDeliveryInfrastructure` disables delivery enforcement for the same state. |

## Report contents

- [verification.md](verification.md) — source anchors, tool surface, opening/run context
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fix + positive/negative regression scenarios
- [01-orientation.md](01-orientation.md) — orientation tools and pre-season facts
- [02-acquisition-and-planting.md](02-acquisition-and-planting.md) — inputs, seed, planting and equipment
- [03-tending.md](03-tending.md) — scouting, sprays, fertility, irrigation, blight
- [04-harvest.md](04-harvest.md) — harvest gate and lot quality attachment
- [05-cure-and-store.md](05-cure-and-store.md) — root storage, curing, Night decay
- [06-sale.md](06-sale.md) — spot/direct/contract sales and settlement
- [07-profit-and-repeatability.md](07-profit-and-repeatability.md) — accounting, repeatability, economics

## Method

- Source-first: every claim was re-checked against current `src/` and `lat.md/`; prior audit contents were overwritten.
- Evidence classes: claims are marked `source-verified` (current code/doc inspection) or `committed-artifact` (lat.md design statement). No `runtime-probed` claim is made.
- `bun test`, the full check chain, and live providers were not run.
- Arithmetic in findings is derived only from constants/expressions in current source (it proves an impossibility/miscount, not that a dispatcher path succeeds).
