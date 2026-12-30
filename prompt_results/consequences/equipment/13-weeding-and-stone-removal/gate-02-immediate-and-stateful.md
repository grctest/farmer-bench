# Gate 2 — Immediate and stateful

**Result:** Functional.
**Evidence class:** `source-verified` (no runtime probe).

## Gate contract fields

| Field | Value |
|---|---|
| Public tool / action | `start_work_order` (`operation: 'weed' | 'stone_pick'`), `activate_work_order`, `scout_field` (read), `calibrate_equipment`, `manage_sprayer clean` |
| Availability predicate | Order phase `M/A/E`; activation gates listed in [gate-01](gate-01-triggerable-and-reachable.md) |
| Handler | `applyFieldOperationCompletion` (`crop-operations.ts:1645`), `scheduler` tick completion at `scheduler/index.ts:2633`, per-zone `applyProportionalFieldEffect` (`zone-commit.ts:90`) |
| Engine mutation | `field.weedSeedbank` via `mechanicalSeedbankAfter`, `field.stoneLoad` − 1 class, `field.sprayDamage`, `field.compaction`, `field.weedResistance`, `field.cropStand.yieldPotentialPerAcre`, `notices[]` |
| Scheduler / Night caller | `scheduler` completion pass; `agronomy` Night/tick pass advances the seedbank (`agronomy.ts:1513`) |
| Persisted state | Field-level scalars and stamps listed above; notices with stable ids |
| Observation / alert | `NOTICE-WEED-INJURY-<orderId>`, `NOTICE-WEED-REJECTED-<orderId>`, `NOTICE-WEED-RESISTANCE-<orderId>`, `NOTICE-STONE-PICK-POOR-CONDITION-<year>-<day>-<field>`, plus `weed:` alerts |
| Recovery action | re-pass after the injury; `spray_field`; `manage_work_windows`; `train_worker` |
| Buyer / disposal gate | none at this gate (no lot yet) |
| Ledger / NAV | none at this gate (labour/fuel settle elsewhere) |
| Exact source symbols | `application-constraints.ts#mechanicalSeedbankAfter` (1091), `#weedPassTimingOutcome` (1065), `#weedToolDecision` (931), `crop-operations.ts#weedResistanceForOrder` (184), `crop-operations.ts` weed branch (1712-1870), `crop-operations.ts` stone_pick branch (2085-2135) |
| Evidence class | `source-verified` |

## First persisted mutation per path

- **Weed pass allowed** — `weedSeedbank = mechanicalSeedbankAfter(seedbank, decision.efficacy * timing.efficacyFactor * efficacyShare, false)`. With `decision.efficacy` 1 (weeder small / hoe medium), timing factor 1 and resistance 0 the seedbank halves; weeder on medium weeds gives efficacy 0.55 and a 0.725× seedbank; `stamp.factor ≥ 0` shrinks it further by `1 - 0.5 * factor`.
- **Weed pass rejected by `weedToolDecision`** (offline/zone path) — `mechanicalSeedbankAfter(seedbank, 0, true)` = `seedbank * 1.05 + 0.02`, plus `sprayDamage +0.15` (hoe on broadcast) or `+0.08`.
- **Mistimed / low-skill pass** — `weedPassTimingOutcome` books `sprayDamage` up to `min(0.15, 0.06 lateCanopy + 0.05 lowSkill + 0.04 tightRows)` and writes `NOTICE-WEED-INJURY-*` naming `train_worker` or `manage_work_windows`.
- **Stone pick** — `stoneLoad = max(0, min(3, field.stoneLoad ?? 0) - 1)`; a pass over planted/emergence/vegetative stand multiplies `cropStand.yieldPotentialPerAcre` by 0.97; saturated (>0.85) adds `compaction +0.05`, frozen (≤0 °C) adds `+0.03`, with `NOTICE-STONE-PICK-POOR-CONDITION-*` naming `manage_work_windows`.
- **Seedbank growth between passes** — the `agronomy` tick calls `advanceWeedSeedbank` at `1/AGRONOMY_TICKS_PER_DAY`: `+0.06/day` while a stand is escaped, `+0.01/day` otherwise, capped `[0,1]`.

## Notes / limits (see findings)

- `store` into `field.weedResistance` only happens on the whole-field completion path; a zoned commitment writes no stamp (F-01).
- The `weed` branch adds no compaction term on a forced wet pass (F-07).
- `field.stoneLoad`, `weedSeedbank` and `weedResistance` are invariant-guarded (`invariants-foundation.ts:59`, `invariants.ts:750`); `compaction` is not (F-10).

## Result

Functional: the first material effect of each reachable pass is a persisted field scalar or stamp, not a transient response.
