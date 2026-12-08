# Findings and fixes: neighbour-creek

Ranked Critical / High / Medium / Low. No Critical or High finding was established from source.

## NC-01 (Medium - scope extended) Night and spray-drift complaints do not mirror `neighbour:neighbour-creek`

- **Evidence class:** source-verified.
- **Evidence:** `recordNeighbourComplaint` only calls `adjustNeighbourStanding` (`src/farmbench/engine/community.ts:625-642`). The Night driver (`:1370-1468`) and the spray-drift chain (`:861-896`, called from `src/farmbench/engine/crop-interventions.ts:412-432`) use it. Only tool paths use `mirrorNeighbourStanding` (`src/farmbench/tools/registry/community.ts:157-169`).
- **Scope extension (enhancement pass):** the non-mirroring callers are broader than Night+drift: `src/farmbench/engine/bees.ts:1801-1811` and `src/farmbench/engine/livestock-husbandry.ts:1732-1736` also call `recordNeighbourComplaint` directly, and `recordDriftComplaint`/`recordDriftComplaintAtMagnitude` remain the spray chain. `get_reputation('neighbour:<id>')` masks the divergence because its neighbour branch overrides the graph record with `neighbour.standing` (`src/farmbench/tools/registry/community.ts:421-447`); the stale value is visible only through the observation `reputation` list (`src/farmbench/engine/observe-views.ts:3699-3708`) and through `get_reputation` with no id (`src/farmbench/tools/registry/community.ts:460-468`). `respond_to_complaint` then mirrors +restored standing (`:1783-1796`), so answering a Night complaint can push the graph above the row instead of reconciling them.
- **Re-verified:** `src/farmbench/engine/community.ts:625-642`, `:1370-1468`, `:861-896`; `src/farmbench/tools/registry/community.ts:157-169` (source-verified).
- **Why it matters:** `get_community` reads `neighbours` while the observation `reputation` list and `get_reputation` without an id read the graph (`src/farmbench/engine/observe-views.ts:3699-3708`). After a drift complaint the two disagree; an agent can see a stale band and make a wrong mitigation decision.
- **Exact fix:** in `recordNeighbourComplaint`, after `adjustNeighbourStanding`, call `recordCommunityReputation(state, neighbourId, delta, 'complaint')` with the same delta, or mirror at the two call sites.
- **Improved fix:** mirror inside `recordNeighbourComplaint` itself (single choke point, covers Night, drift, bees and livestock callers). `recordNeighbourComplaint` is generic over `T extends { neighbours? }`, so either widen it to `FarmState` or add a `FarmState` wrapper that calls both writers; do not mirror at each call site. Then make `respond_to_complaint` reconcile (set the graph to the row after the +restore) rather than blindly adding, so a pre-existing divergence cannot invert. Add an invariant that every `neighbour:<id>` graph record equals `neighbours[].standing` (or drop the graph record for neighbours entirely and document the row as the single authority - but that branch collides with ORC-M1's proposal and the observation list, see cross-report note).
- **Positive regression:** seed a creek at 50, file one drift complaint, assert both `neighbours` standing and `reputation['neighbour:neighbour-creek'].score` fall by the same amount.
- **Negative regression:** a rejected complaint (unknown neighbour) must leave both stores unchanged.

## NC-02 (Medium) No single water-setback authority; the creek gate is advisory

- **Evidence class:** source-verified.
- **Evidence:** `waterSetbackGate` (30 m, creek distance as fallback) is only called by `get_drift_risk` (`src/farmbench/engine/community.ts:701-740`; `src/farmbench/tools/registry/community.ts:1863`). Irrigation enforces `fieldWaterSetbackCheck` at 10 m (`src/farmbench/engine/water-rights.ts:1382-1389`; `src/farmbench/tools/registry/field-work-irrigation-gates.ts:85-106`). Manure reads `field.distanceToWaterM` (`src/farmbench/tools/registry/manure.ts:553-571`). Spray buffers read the nearest sensitive neighbour (`src/farmbench/tools/work-order-planning.ts:506-511`).
- **Why it matters:** the same water body is 400 m away in one model and 8/60 m in another; an action can be "safe" under one gate and "violating" under another, and the creek-specific 30 m rule never blocks anything.
- **Exact fix:** one resolver, e.g. `resolvedWaterSetbackM(state, fieldId)` that prefers the persisted water-body neighbour distance, with one published threshold used by spray, irrigation and manure.
- **Positive regression:** a field 5 m from water is refused by all three paths with the same code.
- **Negative regression:** a field 400 m from water is accepted by all three with no warning.
- **Re-verified:** `src/farmbench/engine/community.ts:701-740` (`WATER_SETBACK_MIN_DISTANCE_M = 30` at `:702`, gate `:704-740`, sole caller `src/farmbench/tools/registry/community.ts:1863`); `src/farmbench/engine/water-rights.ts:1363-1399` (water breach only when `< 10 m` and `mm > 20` at `:1382-1389`); `src/farmbench/tools/registry/manure.ts:552-582` with `MANURE_SETBACK_M.waterM = 30` (`src/farmbench/engine/manure-application.ts:560-564`, check `:666-683`); `src/farmbench/tools/work-order-planning.ts:506-511` (source-verified). Field water distance comes from `fieldSetbackDistancesFromFeatures` (8 m for `flood_risk`, else 60 m; `src/farmbench/engine/water-rights.ts:1410-1423`, opening at `src/farmbench/engine/scenario.ts:453-458`) versus the creek's 0.4 km catalog distance. So there are three code paths with two published thresholds (30 m gate, 30 m manure, 10 m irrigation) that mostly read the field distance, while the creek model says 400 m - the distance-authority divergence holds.

## NC-03 (Medium) Spray standing pricing is opt-in, so creek standing has no default spray-price effect

- **Evidence class:** source-verified.
- **Evidence:** `sprayStandingPricingEnabledFor` returns true only when `runConfig.sprayStandingPricingEnabled === true` (`src/farmbench/engine/run-config.ts:344-347`); the multiplier is applied only then (`src/farmbench/tools/registry-work-orders.ts:395-401`, `:2154`). `pricedSprayStandingMultiplier` itself always reads creek standing (`src/farmbench/tools/work-order-planning.ts:543-547`).
- **Correction (enhancement pass):** `DEFAULT_RUN_CONFIG` does not exist anywhere in the tree. The default is the *absence* of the flag: `resolveRunConfig` only writes it when the selection sets it true (`src/farmbench/engine/run-config.ts:274-276`) and the only opt-in is the CLI `--spray-standing-pricing` flag (`src/farmbench/cli/args.ts:153`; `src/farmbench/cli/commands/run.ts:170-171`). Also `src/farmbench/tools/registry-work-orders.ts:2154` always *reports* `standingMultiplier: pricedSprayStandingMultiplier(state)` in result data even when the multiplier is not applied to the bill (`:395-401`), so the readout can show a standing multiplier that was not priced.
- **Why it matters:** in a default run the documented standing→spray-cost consequence is inactive; an agent cannot learn that keeping the creek happy lowers spray cost.
- **Exact fix:** enable the flag by default in `DEFAULT_RUN_CONFIG`, or apply the multiplier unconditionally and keep the flag only as an opt-out.
- **Improved fix:** there is no `DEFAULT_RUN_CONFIG` to edit. Either (a) make `sprayStandingPricingEnabledFor` default to true when the flag is `undefined` (`src/farmbench/engine/run-config.ts:344-347`) and keep an explicit `false` as opt-out, or (b) apply `pricedSprayStandingMultiplier` unconditionally in `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:395-401`) and gate only the *displayed* value at `:2154` on whether it was actually priced. Option (a) changes every run's spray cost - check the seeded reference run and any committed golden snapshots before doing it; option (b) is the same economic change. No other report in this batch proposes a spray-pricing change, so no cross-report collision.
- **Positive regression:** with default config, a spray bill at creek standing 20 is strictly higher than at standing 80.
- **Negative regression:** a run with the flag explicitly false must reproduce today's bill exactly.

## NC-04 (Low) Water body has no first-class exchange interaction

- **Evidence class:** source-verified.
- **Evidence:** donation rejects `water_body` (`src/farmbench/engine/community.ts:94-97`; `src/farmbench/tools/registry/community.ts:268-278`); trade rejects it (`src/farmbench/engine/community.ts:99-102`; `src/farmbench/tools/registry/community.ts:873-884`); `share_equipment` accepts any neighbour (`src/farmbench/tools/registry/community.ts:1143-1149`).
- **Why it matters:** the stakeholder is mostly a passive setback/drift target; "discovery and interaction" is only partly realized.
- **Exact fix:** either add a riparian/water-quality action or document water bodies as complaint/setback-only counterparties and remove the equipment-share loophole for non-trading kinds.
- **Positive regression:** a documented water-body action succeeds and moves standing.
- **Negative regression:** donating or trading with a water body still returns `INVALID_COUNTERPARTY`.
- **Re-verified:** `src/farmbench/engine/community.ts:94-102`; `src/farmbench/tools/registry/community.ts:268-278`, `:873-884`, `:1143-1149` (source-verified). Additional precision: `share_equipment` is not only ungated by kind, it credits +5 neighbour standing at lend time (`src/farmbench/tools/registry/community.ts:1240-1245`, reason string `'shared equipment returned'`) and `return_equipment` neither credits standing nor enforces the due day (`:1322-1339`; no Night consumer of `communityEquipmentLoans`). For a water body this is the only positive standing source and it is repeatable per lend/return cycle. Shared root cause with neighbour-farmer NEW-02; fix once in the equipment-share handler.

## NC-05 (Low) Two standing models with divergent terms multipliers

- **Evidence class:** source-verified.
- **Evidence:** `communityStandingMultiplier`/`communityTermsMultiplier` (`src/farmbench/engine/community.ts:142-153`) versus `reputationPriceMultiplier`/`reputationTermsMultiplier` (`src/farmbench/engine/reputation.ts:109-117`).
- **Why it matters:** the prompt and some docs name the reputation pair, while neighbour exchange uses the community pair; terms move in opposite directions with standing, so readers can be misled.
- **Exact fix:** have one module delegate to the other, or document the mapping in `lat.md/community-welfare.md#Counterparty reputation`.
- **Positive regression:** at score 50 both pairs return exactly 1.0.
- **Negative regression:** at score 100 the documented multiplier equals the one the tool actually applies.
- **Re-verified:** `src/farmbench/engine/community.ts:142-153`; `src/farmbench/engine/reputation.ts:109-117` (source-verified). At 50 both pairs are 1.0; at 100 community terms = 0.95 while reputation terms = 1.1, so the directions genuinely diverge. `communityTermsMultiplier` is read by neighbour buys (`src/farmbench/tools/registry/community.ts:178`) and `reputationTermsMultiplier` by buyer/elevator/vet paths (`src/farmbench/engine/buyer-standing.ts:134`; `src/farmbench/engine/elevator.ts:1352`), so they price different counterparties today.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| NC-01 | Corrected - mechanism confirmed, scope extended to bees/livestock callers and to the `respond_to_complaint` inversion; improved fix |
| NC-02 | Confirmed - re-verified at current lines |
| NC-03 | Corrected - stale fix symbol `DEFAULT_RUN_CONFIG`; improved fix |
| NC-04 | Confirmed - plus equipment-share standing mint noted (canonical fix in neighbour-farmer NEW-02) |
| NC-05 | Confirmed - re-verified |

Counts: confirmed 3, corrected 2, invalidated 0, new 0. Evidence classes: source-verified for all material claims; no committed-artifact, runtime-probed or historical claim relied upon. Runtime not re-probed.
