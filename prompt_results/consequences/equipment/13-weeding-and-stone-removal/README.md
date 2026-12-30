# Consequence audit — weeding and stone removal

Static consequence audit for `prompts/consequences/equipment/13-weeding-and-stone-removal.md`. Re-derived source-first from the current tree on 2026-12-28. Prior reports in this folder were treated as historical leads only and have been overwritten.

## Scope

Primary assets, in scope:

| Asset | Catalog id | Kind | Capability | Mount / power | Width | Ac/h | New / used / lease c | Lead |
|---|---|---|---|---|---|---|---|---|
| Stone picker | `stone_picker` | `stone_picker` | `stone_pick` | tractor / 75 hp | 2.4 m | 3 | 1,500,000 / 787,500 / 33,750 | 0 d |
| Mechanical weeder | `mechanical_weeder` | `weeder` | `weed` | tractor / 75 hp | 6.1 m | — (catalog null) | 900,000 / 472,500 / 20,250 | 0 d |
| Row hoe | `row_hoe` | `weeder` | `weed` | tractor / 75 hp | 6.1 m | — (catalog null) | 400,000 / 210,000 / 9,000 | 0 d |

None of the three is in `starting_fleet`; all three are tractor-mounted, so a compatible tractor (≥75 hp, `mount: 'tractor'`) and purchase/lease are prerequisites. Buying issues a generated `machineId` distinct from `equipmentId`; an opening-fleet machine has `machineId === equipmentId`. Coupling paths only: crop quality, pests, tillage policy, storage, markets, labour.

## Run identity

| Dimension | Value |
|---|---|
| Seed | `1` (repeat `2`, `3` on the same fixed policy) |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` default: field `F-001`, 40 ac, leased parcel, `stoneLoad = initialStoneLoadForTexture(soil.texture, seededDraw)`; three primary implements absent |
| Observability | `full` |
| Livestock detail | `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (`730` days for multi-season seedbank claims; `realism_v1` when zone/grid weed spread matters) |

Runtime behaviour was **not** re-probed: no operator authorization for a fixed-seed dispatcher probe was supplied. Every claim below is `source-verified`; no `runtime-probed` claim is made and no numeric settling amount was executed.

## Evidence classes used

- **source-verified** — read directly in current `src/` (all material claims).
- **committed-artifact** — catalog JSON and shipped docs pinned in the tree.
- **runtime-probed** — none.
- **historical** — prior `prompt_results/` text, used only in *Resolved since prior audit*.

## Verdict

**Partially functional.**

- **Technical result:** partially functional. Work-order creation, activation gates, persisted stone/weed state, harvest settlement, breakdown/repair, resale/auction and ledger postings are live and bounded, but three implement-scoped gaps remain: zoned `weed`/`stone_pick` completions bypass every timing/injury/resistance/compaction consequence, the three implements have no calibration routine and the one `cultivator_depth` stamp never reaches mechanical seedbank or injury settlement, and `clean_implement` / implement fouling is restricted to tillage/planter.
- **Economic result:** **not verifiable** in this pass (source-only). The dockage, wear and repair arithmetic is integer-cents and bounded, but no fixed-seed settlement was executed; note also the double stone-dockage path (quantity and value) documented as F-05.

## Gate summary

| Gate | Result |
|---|---|
| 1. Triggerable and reachable | Partially functional — orders, gates and breakdowns reachable; no implement-specific structural failure for the three implements; no calibration route |
| 2. Immediate and stateful | Functional — persisted `weedSeedbank`, `stoneLoad`, `sprayDamage`, `compaction`, `field.weedResistance`, notices |
| 3. Progressive and bounded | Functional — explicit clamps (`0..1`, `0..3`, wear ≤5/run, breakdown ≤0.25/0.6, bruise ≤0.12) |
| 4. Propagating | Partially functional — harvest lot dockage, quality factor, shared-implement resistance carry, machine wear; no adjacency weed spread and no soil-sensitive field value |
| 5. Persistent | Functional — no year-boundary reset; invariant-checked seedbank/stone/resistance |
| 6. Observable and actionable | Partially functional — field stone/weed readouts and alerts exist; no service/calibration/fouling alerts for the three implements, `get_upkeep` carries agent-booked debt only |
| 7. Recoverable at real cost | Partially functional — re-pass, repair, lay-up, replacement reachable; calibration, cleanout and custom-hire are not |
| 8. Valued and refused correctly | Functional with a caveat — dockage is embedded in lot quantity so no outlet can launder it; stone dockage is applied twice (F-05) |
| 9. Settled and durable | Functional — repair/stone-strike posts once-keyed; replacements/auction settle against the same resale basis |
| 10. Repeatable and economical | Not verified at runtime — source paths survive rollover; no second-season execution |

## Top findings

| Id | Severity | Finding |
|---|---|---|
| F-01 | High | Zoned `weed`/`stone_pick` completions skip injury, timing, resistance, trample and wet-ground compaction settlement |
| F-02 | High | No calibration kind for `weeder`/`stone_picker`; `cultivator_depth` never reaches `mechanicalSeedbankAfter` or injury |
| F-03 | Medium | `clean_implement` / `implementFoulingPct` refuses all three implements (tillage/planter only) |
| F-04 | Medium | No implement-specific structural break for weeder/stone picker (only the tractor's power-unit roll) |
| F-05 | Medium | Stone bruise dockage applied twice at harvest (valuation factor and harvested quantity) |
| F-06 | Medium | No custom-hire service for `weed`/`stone_pick`; unknown services fall back to `haul` |
| F-07 | Medium | Forced wet mechanical weed pass adds no compaction uplift |
| F-08 | Low | `weedSeedBankEntryAfterControl` / `weedSeedBaseReturn` have zero live callers |
| F-09 | Low | `get_upkeep` is agent-booked only; no implement service/calibration debt rows |
| F-10 | Low | `compaction` has no invariant bound |
| F-11 | Low | Weed/stone alerts carry no deadline; seedbank alert floor 0.25 vs gate floor 0.10 |
| F-12 | Low | Farmland valuation ignores stone/seedbank/compaction |

Full detail, exact fixes and positive/negative regressions: [findings-and-fixes.md](findings-and-fixes.md).

## Caveats

- No runtime probe, seed replay, 730-day run or `realism_v1` run was executed (not authorized); gate 10 is therefore a source-path argument, not a pass.
- `machineId` is only known at runtime for purchased units; catalog ids (`equipmentId`) are used as the stable reference and both fields are named where they can diverge.
- `applyMachineLayUp`, `settleMachineSpills` and `runScheduledMaintenance` are module-private functions in `machinery-system.ts` with live Night callers; they are not exports and were not treated as defects.
- Numbers quoted are source constants and closed-form clamps, not measured run outputs.

## Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
