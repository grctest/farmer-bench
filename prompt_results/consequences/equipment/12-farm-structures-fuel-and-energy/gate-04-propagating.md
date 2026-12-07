# Gate 4 — Propagating

**Verdict: Pass for stored grain, herds, machines, power; Partial for protected crops (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Failed bin, failed barn, storm, outage, fuel leak |
| Handler | `failedStorageSpoilageFactor` (`infrastructure-assets.ts:1172`), `barnCapacityLossHead` (`:1141`), `powerAvailable` (`power-system.ts:215`), `applyYardTankLeak` (`machinery-system.ts:2130`) |
| Engine mutation | Night grain shrink (`market-system.ts:527`); housing capacity; automation stop; diesel lot draw |
| Scheduler / Night caller | Night ticks |
| Persisted state | lot quality/quantity, structure condition, power state |
| Observation | spoilage via market status; outage status; leak notice |
| Recovery action | repair, refuel, generator service |
| Buyer / disposal gate | storage-related buyer refusal via lot quality |
| Ledger / NAV | inventory and structure write-down |
| Exact source symbol | `failedStorageSpoilageFactor`, `powerAvailable` |
| Evidence class | source-verified |

Stored contents, livestock shelter, covered machines, automation, water and energy propagate. Protected-crop yield does **not** propagate from its structure's condition (F12-1).
