# Stage 6 — Wear, service and breakdown

Persona: seed `farmer-bench-audit-ftw-37`, `standard`, opening `standard`, 365 days / 1460 ticks. Runtime not re-probed.

## Evidence matrix

| Claim | Class | Symbol / location | Gate |
|---|---|---|---|
| Both structures decay monthly by 0.5 condition | source-verified | `engine/finance/household-night.ts#structuresWearNight:13-28` | Effective |
| Wear does **not** recompute `resaleValueCents` | source-verified | `household-night.ts:22-28` vs `machinery.ts#withRecomputedResale:286-298` | Settled — PARTIAL |
| Storm damage reaches both utilities via live caller | source-verified | `engine/events.ts:608-616` → `infrastructure-assets.ts#applyStructureWeatherDamage:343-429` | Executed — PASS |
| Flood exposure reaches both utilities via live caller | source-verified | `engine/events.ts:617-637` → `infrastructure-assets.ts#applyFloodAssetExposure:466-` | Executed — PASS |
| Failed `water_system` stops the watering **tool**, not the herd tick | source-verified | `registry-livestock.ts:1019-1032`; no engine reader of structure id | Effective — FAIL |
| Failed utility observable with specific code | source-verified | `PREREQUISITE`/`enablingTool:'repair_infrastructure_asset'` (`registry-livestock.ts:1023-1030`); `STRUCTURE_STORM_DAMAGE` notice (`infrastructure-assets.ts:421`) | Observable — PASS (partial) |
| Service action reachable with cost+time | source-verified | `repair_structure` (`machinery-repair.ts:300-394`) has cost, **no delay** | Effective — PARTIAL |
| Machine breakdown/wear has separate richer loop (out of scope except as consumer) | source-verified | `machinery-system.ts:204-260` | — |

## Full trace

- **Public tool/action + exact schema.** `manage_livestock action:'water'` (gate), `repair_structure` (`structureId`, `conditionGain`), `get_structure_status`-style reads via `observe`, `protect_flood_assets` (`assetId` CSV).
- **Registration / availability predicate.** `repair_structure` registered via `repairToolEntries` (`registry/machinery.ts:635`, `registry.ts` machinery group). `manage_livestock` gated on livestock domain.
- **Handler.** `applyStructureWeatherDamage` (`infrastructure-assets.ts:343`) lowers condition by up to 40 and sets `fullResaleValueCents`, `stormDamagePct`, `floodProtected:false`; `applyFloodAssetExposure` lowers up to 15 unless `floodProtected`.
- **Engine mutation.** `structuresWearNight` (monthly); `events.ts#createEventSystem` applies storm/flood at event onset/Night. Condition 0 makes watering tool reject.
- **Scheduler / Night caller.** `runNightDomainPasses`/finance Night (`lat.md/finance-night.md`); events system is in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-42`).
- **Persisted state + invariants.** `structure.condition` bounded 0..100 in `invariants-extra.ts:664`; `assertStateInvariants` (`invariants.ts:89`) runs every tick/snapshot.
- **Observation / alert.** `STRUCTURE_STORM_DAMAGE` notice names `repair_structure` (`infrastructure-assets.ts:411-424`); herd-water prerequisite names enabling tool; `observe-alerts.ts` publishes damage-related alerts.
- **Ledger / NAV settlement.** Damage is a write-down on `resaleValueCents` and a signed `environmentalQualityBreakdown.structureConditionCents` (`scoring.ts#structureWriteDownCents:268`), no direct cash entry; `repair_structure` posts `repairs`/`cash` once.
- **Evidence class.** `source-verified`.

## Stage verdict

**Partially functional.** Wear, storm and flood are live and consequential in NAV. The advertised "failed water system stops stock water" fails outside the watering tool (`FTW-03`), wear leaves the resale field stale once a full basis exists (`FTW-14`), and structure repair has no time cost (`FTW-09`).
