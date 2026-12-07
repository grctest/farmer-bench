# Stage 11 - Storage: ideal conditions, rot by condition, spoilage-to-price (sugar beet)

**Stage question:** Does sugar beet clamp for 10-30 days with frost protection (not in a grain bin), does warm/wet/frozen holding accelerate rot faster than the protected path, does sucrose fall and tare rise over the window, and does spoilage reach the value factor and sale price?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `store_root_crop`, `protect_clamp`. |
| Reachable | Pass | source-verified | Needs root lot + structure. |
| Executed | Pass | source-verified | Storage state written; Night decay runs. |
| Effective | Pass | source-verified | Sucrose/tare/quantity move. |
| Observable & recoverable | Pass | source-verified | Clamp status, frost protection, alerts. |
| Settled & durable | Pass | source-verified | Loss monotone; lot dropped at zero. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Clamp clock from catalog 10-30 d | `grain-handling.json` sugar_beet 240-720 h; `crop-quality.ts#rootHoldingDays` -> 20 d | source-verified | confirmed |
| `sugarBeetStorability` | `crop-quality.ts:544-568` (storability 0.55-0.95, `curingDays = rootHoldingDays('sugar_beet').days`, `storageLossPct = 0`) | source-verified | confirmed |
| Night decay writer | `advanceStoredCropQuality` from `agronomy.ts:2139` | source-verified | confirmed |
| Quantity loss from storability | `crop-quality.ts:1414-1418` `idealMonthlyLoss = clamp((1-storability)*30, .01, .12)` | source-verified | confirmed |
| Clamp condition multipliers | `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` 1/1.8/2.4/3 (`266-273`), consumed `1443-1446` | source-verified | confirmed |
| Sucrose decay / tare rise | `crop-quality.ts:1540-1573`: `sugar -= days*0.015*clampMult`, `tare += days*0.01*clampMult` | source-verified | confirmed |
| Frost protection | `rootFrostExposureLossPct` (`471-477`); `applyRootFrostExposure` (`480-534`); `protectClampLot` (`2504+`); protect order `storage.ts:154-207` | source-verified | confirmed |
| Spoilage reaches price | grade regraded in place; `sugarContentPct`/`tarePct` persisted; `settledLotPriceCents` reads persisted grade/value | source-verified | confirmed |
| Storability drives sucrose decay rate | **No** - decay is a fixed rate times clamp multiplier; only quantity loss reads `storability` | source-verified | **SBT-05** |
| bin mixing / heating risk apply | `storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk` - grain-structure paths | source-verified | confirmed (shared) |

## End-to-end trace

1. **Tool** - `manage_storage` `store_root_crop` / protect.
2. **Schema** - lotId, structureId, temperatureC/relativeHumidityPct, clampCondition/clampHoldDays.
3. **Handler** - `storage.ts` root branch validates unit/quality and writes clamp fields.
4. **Engine mutation** - Night `advanceStoredCropQuality` applies quantity loss, sucrose/tare decay, regrade; `applyRootFrostExposure` on freezing nights.
5. **Scheduler/Night** - agronomy night pass is sole writer.
6. **Observation** - clamp age, sugar/tare/grade, frost protection (`observe.ts:420-440`).
7. **Ledger/NAV** - storage cost; inventory value; NAV.
8. **Invariants** - monotone loss, integer curing days.

## Source-verified specifics

- A frozen clamp multiplies monthly loss by 3 and sucrose decay by 3 (`ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`), matching "warm/wet or frozen clamps rot faster".
- Frost exposure charges 0.5% per sub-zero degree capped at 5% per night, only when the clamp is not `protected` (`crop-quality.ts:471-477`).
- Tare rise is monotone, so a long/wet clamp pushes a US No.1 lot toward US No.2/sample through `sugarBeetGradeForMeasuredQuality`.

## Gaps

- **SBT-05 (Low):** `sugarBeetStorability` at harvest (0.55-0.95) is persisted, but the sucrose/tare decay in `advanceStoredCropQuality` uses a fixed 0.015/0.01 per day times clamp condition and ignores that storability. A low-sugar high-tare lot rots in quantity faster but its sugar does not decay faster than a sound lot in the same clamp. Fix: scale the decay rate by `(1 - storability)` or by a factor from it.
- No probe that a badly clamped lot earns visibly less.
