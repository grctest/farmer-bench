# Gate 7 — Recoverable at real cost

Verdict: **Pass (partial)**.

| Recovery | Reachable | Cost | Symbol | Evidence |
|---|---|---|---|---|
| Repair asset | yes | recorded repair cost | `repair_infrastructure_asset` (`tools/registry/infrastructure.ts:247`) | source-verified |
| Repair structure | yes, needs loader construct order | resale-proportional | `repair_structure` (`tools/registry/machinery-repair.ts:407`) | source-verified |
| Repair machine | yes | quote | `repair_machine` (`:47`) | source-verified |
| Repair tile | yes | engine-derived | `repair_tile` (`tools/registry/infrastructure.ts:966`) | source-verified |
| Protect flood | yes | sandbagging or free in flood window | `protect_flood_assets` (`:784`) | source-verified |

Fire/spill cleanup recovery was not traced (not re-probed).
