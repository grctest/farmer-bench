# Findings and fixes - NPC-competitor benchmark farmer

Resolved items in the prompt (live tick, elevator contention, relative-NAV separation, F109-02 canonical `DAILY_RETURN_BPS`) are not re-reported.

## NPC-01 - NPC contractor-capacity contention is published but not applied (High)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/runner/competitors.ts#shareArenaCapacity` (223) is consumed by `src/farmbench/tools/registry/advanced-systems.ts:2872` (readout) and `src/farmbench/validity/competitors.ts`; `src/farmbench/engine/contractor-capacity.ts#bookContractor` never reads it.
- **Why:** the arena reports a reduced farm contractor share, but bookings draw from the full seeded regional pool, so NPC contention is cosmetic - the agent is not actually competing for contractor crews. Elevator contention, by contrast, is enforced (`competitorQueueBuForDay` at `logistics.ts:471,562,679,1347`).
- **Fix:** thread the arena's farm contractor share into `contractorPoolCrewDays`/`bookContractor` (or pass it as an explicit capacity input from the scheduler), so booked NPC crews reduce available crew-days.
- **Positive regression:** with NPCs consuming 60% of a service pool, the agent can book at most the remaining share and gets `CONTRACTOR_UNAVAILABLE` beyond it.
- **Negative regression:** in a run with no competitors the pool and rates are unchanged.

## NPC-02 - Buyer offers versus NPC occupancy (not re-confirmed)

- **Evidence class:** historical lead, not confirmed this session.
- **Where:** the queue-cost and delivery gates do read `competitorQueueBuForDay` (`logistics.ts:471,562,679,1347`), so the claim that offers ignore occupancy may be stale. It is recorded as unverified rather than re-reported.
- **Fix if still true:** feed the same NPC booked bushels into every buyer-quote path.

## NPC-03 - Competitor-beating outcome unproven (High, economic)

- **Evidence class:** committed-artifact (absence).
- **Where:** no fixed-seed attempt that measures farm NAV relative to the scripted arena; mixed reference unprofitable on seeds 1-3.
- **Fix:** add a relative-NAV lens/driver with committed paired evidence and a provisional band.
- **Positive regression:** the arena ranking is reported with `ranked: false` and a recorded delta.
- **Negative regression:** the official leaderboard contains no neighbour rows.
