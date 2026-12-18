# Gate 7 — Recoverable at real cost (potato)

Verdict: **Partial** [source-verified; no runtime probe].

## Trace tuple

| Field | Record |
|---|---|
| Public tool/action and schema | `plant_field` (replant), `spray_field`, `manage_storage action=protect_clamp`, `configure_root_store`, `process_harvest_lot`, `donate`, `start_work_order` (till), `get_replant_advice` |
| Registration / availability predicate | phase-gated; `protect_clamp` under M/A/E `manage_storage` |
| Handler | field/storage/postharvest/community/scheduler handlers |
| Engine mutation | replant stand, blight pressure reduction, clamp protection, cellar readings, graded lot, donation receipt, plow flag clear |
| Scheduler/Night caller | completion/settlement paths |
| Persisted state | stand, lot quality, ledger, structure, history |
| Observation/alert | replant advice, storage status, plow alert |
| Recovery action | see table |
| Buyer/disposal gate | donation accepts sound unsellable lots; refused/held lots exit at a posted disposal cost |
| Ledger/NAV settlement | each recovery posts once (seed expense, clamp fee, processing cost/premium, disposal) |
| Exact source symbol | `timing-curves.ts#replantEconomics` (891), `registry-work-order-planting.ts` replant guard (841–854), `storage.ts#protectClampPaid` (281), `postharvest.ts#processHarvestLot` (500), `food-safety.ts#disposeRefusedLot` (739) |
| Evidence class | source-verified |

## Recovery comparison

| Action | Reachable | Cost | Bounded once | Residual damage |
|---|---|---|---|---|
| Replant a failed/thin stand | yes (`replant: true`, population/crust triggers) | full seed + fuel/labour; `replantEconomics` returns net benefit and recommendation | one new stand per order; seed consumed once when bound | prior stand history retained; planting fitness includes prior pressure |
| Blight spray | yes (`spray_field`, potato-only label, vegetative..flowering) | product + pass | label max 1.2 L/ac, 3.6 L/ac annual | reduces but does not erase pressure; outside the window it earns no protection |
| Careful lift / rock trap | only machine-setting changes (`rockTrapEngaged`); no distinct "careful re-dig" tool | machine configure | per order | bruise already stamped on the lot is not cleared |
| Re-cure | **not reachable** — no re-cure action exists; only `configure_root_store` (conditions) and `protect_clamp` (storability +0.1) | clamp fee 1,200¢; cellar correction free to record | once per lot (`PRECONDITION_FAILED` if already protected) | `storageLossPct` never falls; rot share never falls |
| Sort / grade | yes (`process_harvest_lot`) | labour 30¢/min + energy | one pass per lot (`ALREADY_GRADED`) | can rewrite grade; see F5 |
| Cull/feed diversion | potato has no feed/cull outlet; `donate` is the lawful zero-value path | donation posts no cash; refused lots post disposal (≥2,500¢, 5¢/unit, cap 50,000¢) | once per transfer id / lot | grade/hold truth preserved |
| Next-season plow | yes (`start_work_order` till) | till fuel/wear/implement | clears flag once | history marker remains as rotation memory |

## Findings

- Recovery is real and charged once, and no recovery restores full value for free (clamp cap 0.95, loss never falls).
- The only potato recovery that can *raise* the recorded grade is post-harvest grading, and it ignores the source grade (F5) — that is an over-restoration, not a free one, because the line's labour/energy cost exceeds the 18–22% premium at catalog values.
- There is no re-cure path and no potato cull/feed outlet (F12).
