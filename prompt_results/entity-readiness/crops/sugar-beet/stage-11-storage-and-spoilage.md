# Stage 11 — Storage: ideal, rot by condition, spoilage-to-price

**Stage verdict: Partially functional.** A real clamp clock, storability record and
nightly shrink exist, and grade downgrade reaches price. But rot is condition-blind,
sugar/tare do not degrade over the holding window, and "frost protection" is prose
rather than a state-backed mechanic.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate(s) |
|---|---|---|---|
| `sugarBeetStorability` / `rootHoldingDays` live | `src/farmbench/engine/crop-quality.ts#sugarBeetStorability:251` called `:419`; `#rootHoldingDays:178` (240–720 h → clamp 10–30 d) | source-verified | Effective |
| Clamp tool + capacity | `src/farmbench/tools/registry/storage.ts#store_root_crop:1330-1501` (`build_root_storage` at `operations.ts:381`) | source-verified | Reachable/Executed |
| Nightly decay | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:465-511` called `agronomy.ts:1365` (night only) | source-verified | Executed |
| Grade regrade on decay | `application-constraints.ts#regradedRootGrade:1376-1393` called `crop-quality.ts:499` | source-verified | Effective |
| Spoilage → price | `valueCents` reduced `:504`; grade discount via `GRADE_DISCOUNTS` in `settledLotPriceCents` | source-verified | Effective (partial) |
| Warm/wet/frozen accelerates rot | **absent** — `advanceStoredCropQuality` has no temperature/humidity/frost input; `storageTemperatureC`/`HumidityPct` echoed as null from `grain-handling.json:195-196` | source-verified | Effective (**fails**) |
| Sugar degrades / tare rises in clamp | **absent** — only generic `monthlyLoss` + grade step; `sugarContentPct`/`tarePct` unchanged | source-verified | Effective (**fails**) |
| Frost protection mechanic | **prose only** — `grain-handling.json:201` handling_notes; `store_root_crop` echoes notes `:1491` | source-verified | Effective (fails) |
| `binMixingSpoilageShare` / `siloHeatingRisk` grain-only | `drying.ts:240,699`, `market-system.ts:336`; not applied to root lots | source-verified | Correct scoping |
| Holding-window alert | `crop-quality.ts#rootHoldingAlerts:216` → `observe.ts:264` | source-verified | Observable |

## Full trace

- **Public tool / action + schema**: `store_root_crop` (`storage`, `M/A/E`, args `lotId|structureId`) `storage.ts:1330`; `build_root_storage` (`operations`) `operations.ts:381`; `manage_storage` `dry_batch` (grain only) `logistics.ts`.
- **Registration / availability predicate**: single registrations; `store_root_crop` redirects from `store_grain` for root lots (`storage.ts:883`); no prerequisite domain.
- **Handler**: validates root profile (`handling_class === 'root'`), root weight unit, storageQuality presence, capacity; writes `storageStructureId` and preserves harvest `storedYearIndex`/`storedDay` (`storage.ts:1458-1476`).
- **Engine mutation**: nightly `advanceStoredCropQuality` reduces `quantity` and `valueCents` by `keep`, regrades root lots, writes `storageLossPct`, filters zero-quantity lots (`crop-quality.ts:491-510`).
- **Scheduler / Night caller**: `agronomy.ts:1363-1366` calls it on `phase === 'night'` within `createAgronomySystem`, reached from `runTick` canonical order.
- **Persisted state + invariants**: `InventoryLotState.storageQuality` (storability, curingDays, storedDay, storageLossPct, sugarContentPct, tarePct) on `src/farmbench/engine/state/storage-state.ts`; safe-integer quantity invariant.
- **Observation / alert**: `rootHoldingAlerts` emits `root-holding:{lotId}` with `enablingTool: 'sell_spot'`; `get_storage_status` shows structure/capacity.
- **Ledger / NAV settlement**: lot value shrinks; sale pays settled truth (stage 10).
- **Evidence class**: source-verified.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass |  |
| Reachable | Pass | Auto-provisions capacity if none given (SV). |
| Executed | Pass | Night decay runs. |
| Effective | **Fail** | No condition-dependent rot, no sugar/tare decay, no frost protection state (SB-03). |
| Observable/recoverable | Pass | Holding-window alert exists. |
| Settled/durable | Pass | Lot state persists across night ticks. |
| Repeatable/economical | Pass (tech) |  |

Findings: **SB-03** (primary), **SB-01** (no visible sucrose trajectory in clamp).
