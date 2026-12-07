# Gate 2 — Immediate and stateful

Verdict: **Pass (forage lot seam)**.

| Trigger | First persisted mutation | Symbol | Evidence |
|---|---|---|---|
| Mow | forage field record enters curing | `beginForageCut` via `applyForageWorkOrderCompletion` (`src/farmbench/engine/forage.ts:1236`) | source-verified |
| Rake | windrow `qualityPct` +2 | `:1257` | source-verified |
| Bale | forage lot + inventory lot created, storage id, moisture | `baleForage` via `:1282` | source-verified |
| Night rot | inventory kg consumed, lot quality | `advanceForageNight` (`:720-728`) | source-verified |
| Combustion | inventory kg consumed + ledger loss + notice | `:751-794` | source-verified |
| Test | test record with `resultDay` | `testForageLot` (`:1357`) | source-verified |

All are persisted state fields or ledger posts.
