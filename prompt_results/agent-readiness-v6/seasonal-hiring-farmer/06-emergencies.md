# Stage 6 — Emergencies

**Persona action:** roster an on-call head and fund an overtime bond, cover after-hours events, and reassign work when a hand is unavailable.

**Stage verdict:** **Partially functional (one High, one Medium).** H-01 is resolved: a Night system now calls the resolver for burst pipes and cooler failures. The public `resolve_night_emergency` action, however, trusts caller wage and hours and can produce a 0c covered draw (SH-04), the bond is not escrowed and the on-call head is not checked against employment (SH-05), and reassignment tools exist (`assign_task`, `delegate_work_order`). `URGENCY_HIRE_PREMIUM_CENTS` is a dead constant (SH-10).

## Gate table

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `set_labour_reserve` (`registry/labor.ts:1524`, action `reserve`, phase `M/A/E`) exposes `onCallHead`/`on_call_head`, `bondCents`/`bond_cents`; `resolve_night_emergency` (order 49.7, action `emergency`, phase `M/A/E`) exposes `kind` (validated against `NIGHT_EMERGENCY_KINDS`), `wageCentsPerHour`, `hoursNeeded`, `herdId`. Single entries each. |
| Reachable | Pass | No domain prerequisite; bond check against cash; opening farm can roster a reserve (but see SH-05). |
| Executed | **Fail (caller-trust)** | Cover math uses caller wage/hours (SH-04); covered ledger posts unconditionally, even a 0c entry. |
| Effective | **Fail** | 0c "covered" outcome avoids stock/product/repair loss without a real overtime cost; bond is not escrowed (SH-05). |
| Observable and recoverable | Pass (partial) | Covered/loss notices with `NOTICE-EMERGENCY-*` ids; Night notice carries `enablingTool: 'resolve_night_emergency'`; `noticeEnablingTool` lacks `NIGHT_EMERGENCY_*` entries (SH-11). |
| Settled and durable | Pass (with caveat) | Covered: one `labor`/`cash` ledger posting; uncovered: herd write-off, dumped-milk `losses`/`livestock_sales`, or burst-pipe `repairs`/`cash` posting; bond decremented in state. Caveat: bond can be spent elsewhere (SH-05). |
| Repeatable and economical | Fail | Repeated 0c covers avoid all emergency losses; notice id dedupes same-day/night events but the caller path can emit both codes for one event. |

## Complete trace

- **Public tools / exact schema:** `set_labour_reserve`, domain `labor`, action `reserve`, phase `M/A/E`, description names "on-call reserve", "overtime bond", "burst pipes and cooler failures" (`registry/labor.ts:1524-1529`); keys `onCallHead`, `on_call_head`, `bondCents`, `bond_cents`. `resolve_night_emergency`, order 49.7, action `emergency`, phase `M/A/E`, description names `night_calving`, `burst_pipe`, `cooler_failure` (`:1591-1596`); keys `kind`, `wageCentsPerHour`/`wage_cents_per_hour`, `hoursNeeded`/`hours_needed`, `herdId`/`herd_id`. Published kinds/hours: `labour-management.ts#NIGHT_EMERGENCY_KINDS:180-184`, `#NIGHT_EMERGENCY_HOURS:189-195` (3/4/2).
- **Registration & availability predicate:** one entry each; `normalizeToolArgKeys` mirrors snake_case; `validateToolArgs` accepts both spellings through the broad labour validation schema.
- **Handler → engine mutation:** reserve: `setLabourReserve` bounds (`labour-management.ts:198-220`), cash check, store `labourReserve` with draw stamps (`registry/labor.ts:1530-1584`). Resolver: validate kind/wage/hours (`:1597-1631`), call `resolveNightEmergency` with stored bond/head (`:1634-1640`), covered branch posts ledger and `NIGHT_EMERGENCY_COVERED` notice (`:1650-1696`), uncovered branch applies `unattendedLossCoverFactor`, herd head/value removal + write-off (`:1701-1775`), dumped milk loss (`:1777-1819`), burst-pipe repair (`:1820-1846`), returns `NIGHT_EMERGENCY_LOSS` (`:1849-1858`).
- **Scheduler / Night caller:** H-01 resolved — `engine/labor-system.ts#resolvePersistedNightEmergencies:464-517` scans `burstActive(field, clock)` and a live `cooler_failure` event, dedupes by `NOTICE-NIGHT-EMERGENCY-<kind>-<year>-<day>`, calls `resolveNightEmergency` with **engine defaults** (no caller wage/hours), updates bond and emits a notice with `enablingTool: 'resolve_night_emergency'`. Invoked by `runNightDomainPasses:557`, which runs on the hired path (`:1174`) and the owner-only path (`:628`). `night_calving` has no Night trigger here; it remains reachable via the public action. Reassignment alternatives: `assign_task` (`registry/labor.ts:1116`), `delegate_work_order` (`registry/delegation.ts:276`) with delegated-hand preference in dispatch (`scheduler/index.ts`), and `preemptForHigherPriority` for urgent work orders.
- **Persisted state and invariants:** `state.labourReserve` (`onCallHead`, `bondCents`, lastDraw stamps), `state.livestock` head/value, `state.ledger`, `state.finance.cashCents`, `state.notices`; ledger balance and worker/livestock ids checked by `state/invariants.ts`.
- **Observation / alert:** covered/loss notices (`NOTICE-EMERGENCY-*`, `NOTICE-NIGHT-EMERGENCY-*`); Night notice code inconsistency `NIGHT_EMERGENCY_UNCOVERED` vs tool's `NIGHT_EMERGENCY_LOSS` (SH-11); no `noticeEnablingTool` mapping for these codes.
- **Ledger / NAV settlement:** covered → `labor`/`cash` (one posting); calving loss → `losses`/`livestock_value` write-off; cooler loss → `losses`/`livestock_sales`; burst pipe → `repairs`/`cash`. All flow into cash and NAV once per event via the ledger authority.

## Evidence matrix

| Claim | Evidence class | Symbol |
|---|---|---|
| Published emergency kinds, hours, 1.5× overtime | source-verified | `labour-management.ts:174-195,223-236` |
| Night calls resolver for burst pipe / cooler failure (H-01 resolved) | source-verified | `labor-system.ts#resolvePersistedNightEmergencies:464-517`, `#runNightDomainPasses:557` |
| Covered/uncovered outcomes differ in stock/product/repair | source-verified | `labour-management.ts#resolveNightEmergency:267-320`; `registry/labor.ts:1698-1858` |
| Caller wage/hours drive cover cost | source-verified | SH-04; `registry/labor.ts:1608-1624`; `labour-management.ts:275-298` |
| Bond not escrowed; head unchecked | source-verified | SH-05; `labour-management.ts:198-220`; `registry/labor.ts:1556-1584` |
| Urgency premium constant dead | source-verified | SH-10; `registry/labor.ts:99,592-595` |
| Notice code drift / no enabling hint | source-verified | SH-11; `labor-system.ts:507-512`; `observe-alerts.ts:4490-4529` |

Runtime behavior was **not re-probed**; a fixed-seed dispatcher probe was not authorized.
