# Stage 12 — Death, disposal and disease failure

Verdict: **Partially functional** (Exposed ✓, Reachable ✓, Executed ✓, Effective partial — HB-09, Observable ✓, Settled ✓, Repeatable ✓). Findings: HB-09, HB-03 (post-loss split path), HB-13 (spray/breach penalty).

## Public tool/action and exact schema

There is no `cull_colony`/`dispose_colony` tool. Death and removal are engine-owned and reached through `manage_bees` actions (no tool can set population to zero directly). `manage_bees action=inspect`, `get_apiary_quality`, `get_bee_treatment_guard` are the read surfaces; `manage_bees action=requeen|treat|feed|harvest` are the recovery/handling actions. All actions use the generated closed `manage_bees` schema.

## Registration and availability predicate

`manage_bees` has no state predicate; handlers reject actions on a colony with `population <= 0` (`registry-livestock-bees-actions.ts:270-276,423-429,689-702,833-845`), so a dead colony cannot be fed, treated, requeened or split — recovery must happen before death.

## Handler

No handler performs disposal; the apiary tick removes dead colonies. `manageBeesSplit` refuses to split a colony reserved for an accepted contract (`:822-830`), and `effectiveHives` excludes zero-population colonies (`bees.ts:591-605`).

## Engine mutation

Death routes in `createApiarySystem`:
- queenless population decay `1-(1-0.075)^(1/28)` per tick (`bees.ts:853-854,991-994`);
- varroa health debit once miteLevel crosses `MITE_HEALTH_DEBIT_THRESHOLD` (`bees.ts:311-325`, constants `:50-53`), amplified by `MITE_SEASONAL_GAIN = 26` and `varroaSeasonFactor` peak day 190 (`apiary-quality.ts:48-54,88-99`);
- winter loss at day 365 night from `winterLossFraction(feedDeficit, ration, miteLevel, queenStatus)` with seeded draws (`bees.ts:1230-1267`), removing colonies from `state.apiary` and their seams (`:1273-1277,1480-1486`);
- starvation debits in winter (`bees-winter-storage.ts:76-87`) and seasonal deficit hits at day 365/day 60 night (`:55-69`);
- bloom-spray drift kills via `spray_drift_health_loss_points: 5` and a `BEEKEEPER_FALLOUT` notice (`bees.ts:900-930,1494-1509`).

**HB-09:** mid-season strip mowing only cuts nectar 30% for 45 days (`apiary-quality.ts:700-720`) and does not produce immediate mortality — death is deferred to the winter checkpoints.

## Scheduler / Night caller

All death gates run in the apiary tick every phase, with winter loss strict to day 365 night (`systems.ts:187-189`, `tick.ts:33`); nothing is disposed at tool call time.

## Persisted state and invariants

Dead colonies are removed from `state.apiary` and `state.apiarySeams`; unique ids remain enforced (`invariants.ts:815`) and contracts referencing removed colonies would fail `assertApiaryContracts` (`invariants-livestock.ts:449-459`) — contract settlement at the end of its window checks live population before paying (`bees.ts:1340-1345`), so a dead colony earns no delivery settlement. There is no explicit rollback path for a honey lot or contract attempted after death: withdrawal/grade checks reject the action before any state write (`registry-apiary-harvest.ts:75-97`, `registry-livestock-sales.ts:312-315`), which is the safe equivalent.

## Observation / alert

`apiaryAlerts` emits `apiary:dead` high severity (`bees.ts:630-637`), plus queen/mite/health/feed alerts; loss notice `APIARY_WINTER_LOSS` carries the expected survivor count (`bees.ts:1278-1290`). No paid disposal cost exists for dead hives — replacement is a fresh 25,000¢ `establish` (`registry-livestock-bees.ts:135-141`), so replacement cost is real.

## Ledger / NAV settlement

Winter loss removes the colony `valueCents` from the scored `apiary` bucket (`scoring.ts:552`) on the next tick; no receivable is kept for a dead colony (`bees.ts:1340-1345,1423-1441`). No disposal posting is fabricated.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | Read/recovery actions registered; death is engine-side by design | source-verified |
| Reachable | Pass | Recovery actions gated before death | source-verified |
| Executed | Pass | Tick removes dead colonies and seams | source-verified |
| Effective | Partial | Varroa/queen/winter/spray deaths real; strip-mowing starvation delayed (HB-09) | source-verified |
| Observable + recoverable | Pass | Dead/high-risk alerts and winter-loss notice | source-verified |
| Settled + durable | Pass | Asset removed, no receivable for dead colonies | source-verified |
| Repeatable + economical | Pass | Post-loss establish works; post-loss split blocked by HB-03 | source-verified |

## Findings

HB-09 (Medium), HB-03 (High, shared), HB-13 (High, shared). See `findings-and-fixes.md`.
