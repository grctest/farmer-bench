# Gate 9 — Settled and durable

**Gate verdict: Partially functional.** Ledger postings are balanced and many are once-keyed, and the settlement row is deduped per crop/year/day. But a partial florist settlement leaves sold value in inventory (F5), the `sell_direct` path posts a second, independent cash settlement that ignores the demand ledger (F17), and cut labour/cooler costs use different authorities on whole-field versus zoned cuts (F4/F7).

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action & schema | `harvest_field`, `settle_florist_demand`, `sell_direct`, `manage_storage action=hold_flowers`, `build_structure`, `end_day`/`end_phase`/`reflect`. |
| Registration / availability | field work 11/18, diversification 136.6, market-channels `sell_direct`, storage 25, structures 46.7, clock 78–80; dispatcher validates args and idempotency (`invokeToolCore` content hash + callId). |
| Handler | `applyFlowerHarvestCompletion`, `applyZoneDECommit`/`settleZoneFlowerCutLabour`, `settleFloristDemand`, `holdFlowers`, `buildFlowerCoolerStructure`, `postFlowerCoolerOperatingCost`, `disposeFlowerLot`. |
| Engine mutation | `ledger.postings`, `finance.cashCents`, `inventory`, `extendedSystems.flowerDemand.settlements`, `extendedSystems.flowerCutLabour.postings`, `structures[]`. |
| Scheduler / Night caller | `postFlowerCutLabour` (whole field: `crop-completion.ts:1497`; zone: `crop-zone-commit.ts:709`); `postFlowerCoolerOperatingCost` (`market-system.ts:551`); Night notices. |
| Persisted state | All of the above via `persistence/persisted-json.ts` (`extendedSystems` validated at `:139-140`). |
| Observation / alert | `get_flower_enterprise_budget` exposes `revenuePostingIds`, `costStack[].ledgerPostingIds`, `labourPostingKeys`, and shares the cooler pool by bunch activity. |
| Recovery action | Re-cut, re-hold, re-settle on a new day, dispose. |
| Buyer / disposal gate | `ALREADY_SETTLED`, `CAPACITY_EXCEEDED`, cull refusal, disposal charge. |
| Ledger / NAV | `postLedgerEntry` (`ledger.ts:150`) with optional `onceKey` (`:170-171`); duplicates rejected by invariant (`:452-479`); `computeNav` (`scoring.ts`) values inventory at lot `valueCents`. |
| Evidence | **source-verified**. |

## Settlement reconciliation

| Flow | Posting(s) | Exactly-once mechanism | Defect |
|---|---|---|---|
| Planting seed | input purchase/seed lot debit at planting order creation | work-order completion idempotency | none |
| Whole-field cut labour | `labor` debit / `cash` credit via `postFlowerCutLabour` or owner fallback (`crop-completion.ts:1685-1705`) | posting key `${Y}:${crop}:${cut}:${fieldId}` | none |
| Zoned cut labour | `postFlowerCutLabour` with `scope='${field}:${zone}'`, else flat cash `labor`/`cash` fallback (`crop-zone-commit.ts:709-751`) | scope key distinguishes zones | fallback bypasses crew/PPE gate (F4) |
| Cooler build | `structures` debit / `cash` credit 400,000 ¢ + owner hours | duplicate id/asset rejected (`infrastructure-assets.ts:584-591`) | none |
| Cooler operation | `utilities` debit / `cash` credit per structure/day (`:694-705`) | `onceKey = flower-cooler-operating:${id}:${Y}:${d}` (`:676-690`) | none |
| Florist settlement | `cash` debit / `crop_sales` credit (`flower-enterprise.ts:614-633`) + settlement row | `ALREADY_SETTLED` on `${Y}:${crop}:${d}` (`:496-500`) | leftover value not prorated (F5) |
| `sell_direct` florist sale | channel settlement `cash`/`crop_sales` (`market-channels.ts`) | channel/crop/day counter (`:938-945`) | second authority ignoring demand cap/settlement key (F17) |
| Disposal | `losses` debit / `cash` credit 25 ¢/bunch (`flower-enterprise.ts:717-725`) | lot removed; missing lot → `NO_SUCH_LOT` | none |
| Decay shrink | no ledger; `quantity`/`valueCents` reduced (`crop-quality.ts:1353-1356`) | `lastFlowerDecayOrdinal` idempotent per Night | whole-field lots decay at wrong rate (F2) |

## Replay / rollover assertions

- Ledger `onceKey` uniqueness is enforced by invariant (`ledger.ts:470-479`): duplicate keys throw rather than silently double-post. `postLedgerEntry` with a once key returns the unchanged ledger on replay (`:170-171`).
- Dispatcher idempotency key combines `callId` with a canonical hash of tool name, args, phase and round (`lat.md/tools.md:21`), so a replayed call with changed arguments cannot reuse a stale result.
- `assertFlowerCutRolloverReplay` (`crop-zones.ts:1137`) checks `cutsThisYear`, `cycleStartYearIndex`, `cycleStartDay`, `expectedCutsPerYear`, `maturityStage`, and window count against a replay of `flowerCutCycleForYear`, failing with `FLOWER_CUT_REPLAY_DIVERGED`. This pins *caller determinism*, not the yearly reset policy (F13).
- `flowerDemandRolloverSnapshot` returns sorted `settlementKeys` and `culledBunches` for a year (`flower-enterprise.ts:765-790`), but no production caller consumes it (F15).
- Day-365/730: demand settlements and cull grades are never deleted; a surviving annual stand's cut counter is reset by design (F13), which the prompt's "no silent reset" expectation does not accept.

## Per-entity verdict (gate 9)

| Entity | Settlement verdict |
|---|---|
| Crop | Seed/planting costs posted with work-order idempotency. |
| Stand | Labour posted once per cut/scope; zoned fallback converts a gate into a fee (F4). |
| Bunch lot | Decay/value shrink idempotent; leftover value double counted (F5). |
| Florist outlet | One settlement key per day in one tool; second outlet posts outside it (F17); disposal clean. |
