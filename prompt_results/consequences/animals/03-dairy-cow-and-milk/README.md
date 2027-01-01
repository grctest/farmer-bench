# Consequence audit — dairy cow and milk

> **Post-implementation status: all 13 findings implemented and verified — see [Post-implementation verdict](#post-implementation-verdict).** The audit text below is the preserved pre-fix record.

Static, source-first audit of the `dairy_cow` / `milk` enterprise for `prompts/consequences/animals/03-dairy-cow-and-milk.md`. Re-derived in this pass from the current `src/` and `lat.md/` tree. Runtime was **not** re-probed (no fixed-seed public-dispatcher probe was authorized).

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3`) |
| Ruleset | `standard` |
| Observability | `full` |
| Livestock detail | `herd` (individual detail adds per-cow rows through `dairyPerCow` / `advanceDairyCows`) |
| Opening scenario | `LIVESTOCK` contains only `H-001` (layer); a dairy herd is bought via `buy_livestock` and its generated `herd.id` recorded |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | `365` days; `730` days for persistent SCC / dry-off / hold carry-over; `realism_v1` only where extra seams matter |

## Evidence classes used

- **source-verified** — read directly from the current `src/` tree and `lat.md/` docs in this pass.
- **committed-artifact** — none used as behavioural proof in this pass (existing `prompt_results/` text is historical only).
- **runtime-probed** — none; no fixed-seed dispatcher probe was executed or authorized.
- **historical** — prior `prompt_results/` reports and `plans/`, `deferred/`, old audit text; used only as leads.

Every material claim below and in the gate documents is labelled with its class.

## Overall verdict

**Partially functional** (overall), split by dimension:

- **Technical support: Partially functional.** The public surface is complete and reachable (`buy_livestock`, `manage_livestock`, `manage_dairy`, `schedule_health_programme`, `run_herd_diagnostic`, `sell_product`, `cull_livestock`), the Night tick drives lactation, SCC/mastitis, tank physics, milk hold and settlement, and the collection → lot → outlet gate chain is real. Four source-verified defects still weaken the chain: the herd-level tank/hold/antibiotic gates disappear when the herd is culled or its head reaches zero (`H1`); the graded warm-tank dump share is charged twice, at per-tick accrual and again at sale (`H2`); collection-time SCC refusal uses an undocumented `400` limit that contradicts the published `750` ladder (`H3`); and the head-weighted commingled tank temperature dilutes a warm herd while collection reads only the collecting herd's own temperature (`H4`).
- **Economic result: Not verifiable** (no runtime probe, so no measured NAV/cash outcome). The source-derived economics are coherent (Class III base, component/SCC multiplier, skill/calibration/incident discounts, paid cooler service / vet visit / CIP), but two source defects bias the economics in opposite directions: the 400 SCC dump destroys saleable milk at collection, and the double warm-tank discount under-pays warm loads.

## Post-implementation verdict

**All findings implemented and verified.** The four High findings and nine Medium/Low findings above were re-checked against the current tree and fixed at the root cause. The milk gate snapshot now survives culling/zero-head (`H1`), the graded warm-tank haircut is applied once at sale (`H2`), collect and `dairyPerCow` share the published 750 SCC ladder (`H3`), the commingled tank authority is the unclamped hottest herd for both collect and sale (`H4`), spoilage ages from the oldest lot (`M1`), parlor capacity binds on herd head while keeping the NEW-01 per-round session release (`M2`), spills and fires quarantine newly collected milk (`M3`, `M7`), processing carries the milk quality multiplier (`M4`), SCC/mastitis emit an alert (`M5`), the feed→milk helper is live (`M6`), `milk_screen` is a paid lab service (`L1`), and `get_dairy_status` is readable in every phase (`L2`). See `findings-and-fixes.md#implementation-status` and `verification.md#post-implementation-verification` for files, symbols, and executed evidence. The original audit text above is preserved as the pre-fix record.

## Scope and coverage caveats

- Scope is the `dairy_cow` / `milk` enterprise plus shared coupling systems only (food-safety lot gates, livestock sale gate, welfare/care, ledger, scoring, machinery spill, disease). No general crop/finance/weather audit.
- `milkHoldUntilTick`, `antibioticScreenPositive`, `tankTempC`, cooler state and spoilage age are carried on the live herd row; milk lots persist collection-time `scc`, `grade`, `netPriceMultiplier`, `milkFatPct`/`milkProteinPct` and `origin` but **not** the hold/screen/temperature snapshot. This is the root of the cull/head-zero hole (`H1`).
- A milkhouse/parlor fire is modelled only as a persisted herd incident (health/condition/feed debit plus a milk-grade write-down); there is no structure or head loss and no milk-lot quarantine from a fire (`M7`).
- `milkResponseToFeedKg` has no live production caller (validity/metamorphic only); the live feed→milk path is `herdSufficiency` + `productionSufficiency` in `updateLivestock` (`M6`).
- No per-cow parity was probed at runtime; `dairyPerCow` / `advanceDairyCows` were read as source-only.
- `get_dairy_status` and the dairy mutation actions are phase `M/A/E`; Night tank notices are the only same-night dump record (`L2`).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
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
