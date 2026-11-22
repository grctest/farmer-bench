# Stage 4 - Notices

**Question:** are stewardship and safety notices issued and then honoured through the year, with a clawback when an obligation breaks?

**Intent:** `lat.md/land-water.md#Reconsidered land enterprises` states that `enrollLandEnterprise` "records a stewardship or safety notice" and `landEnterpriseAlerts` "reports active obligations". The persona in `prompts/78-conservation-lease-farmer.md` "honours every restriction and notice, and terminates cleanly - or pays the clawback - when plans change."

## What works now

- Notices are issued at enrollment with the enterprise-specific code from `LAND_ENTERPRISES[kind].notice`: `Easement Stewardship` for conservation easements and `Hunting Lease Safety` for hunting leases (`src/farmbench/engine/land-enterprises.ts:16,167`). The seed-1 probe returned `NOTICE-LAND-LAND-conservation_easement-0-1` with that code, and the same entry appeared in `observation.notices`.
- `landEnterpriseAlerts` (`src/farmbench/engine/land-enterprises.ts:286`) produces one low-severity event alert per active enrollment, e.g. "Conservation easement on F-001 through year 1", and `buildObservation` spreads it at `src/farmbench/engine/observe.ts:923`. The seed-1 observation contained that alert, so the agent is reminded of the obligation each round.
- `get_land_enterprise_status` reports `alerts: landEnterpriseAlerts(state).length`, so the count is queryable (`src/farmbench/tools/registry/land-enterprises.ts:72`).

## What is broken or missing now

- **CL-03 (HIGH): notices are notice-only; there is no obligation to honour.** The notice code is written once at enrollment and never read again. `landEnterpriseAlerts` only reports that the enrollment exists - it carries no due date, no duty status, and no compliance outcome. A repository-wide search found no consumer of the strings `Easement Stewardship` or `Hunting Lease Safety` outside `land-enterprises.ts`. Honouring (or ignoring) the notice changes no state, no cash, and no score.
- **CL-03 (HIGH): there is no breach clawback.** The only clawback path is voluntary early exit via `terminateLandEnterprise` and `EARLY_EXIT_CLAWBACK_SHARE = 0.2` (`src/farmbench/engine/land-enterprises.ts:37,220`). There is no night pass, invariant, or tool that detects a broken obligation - for example, cropping an easement field (which stage 3 shows is actually allowed) or failing a safety duty - and posts a clawback. The persona's promised "honour notices or pay the clawback when obligations break" branch is therefore unreachable.
- Note the interaction with CL-02: because `plant_field` is not blocked on an enrolled field, the agent can take an action that a real easement would forbid, and the simulation applies no penalty for doing so - the crop simply freezes. The notice and the restriction are decoupled.

## Exact fixes

- Add per-enrollment duty state to `LandEnrollment` in `src/farmbench/engine/land-enterprises.ts` (for example `duties: readonly { code: string; dueDay: number; acknowledgedDay?: number; breached: boolean }[]`) seeded from `LAND_ENTERPRISES[kind].notice`, plus a published `honourLandEnterpriseDuty(state, enrollmentId, dutyCode, clock)` helper and a tool action that calls it (extend `src/farmbench/tools/registry/land-enterprises.ts`).
- Add a night pass (wired in `src/farmbench/engine/tick.ts` through `src/farmbench/engine/systems.ts`) that marks unacknowledged duties past `dueDay` as breached and posts the clawback through `postLedgerEntry`, reusing the `EARLY_EXIT_CLAWBACK_SHARE` band and the `accountId`/`cash` debit-credit pattern from `terminateLandEnterprise`.
- Extend `landEnterpriseAlerts` to emit a medium/high severity alert for breached or due-soon duties, and extend `get_land_enterprise_status` data to return the alerts themselves (not just a count), so the obligation and its consequence are visible before the deadline.
- Add tests in `tests/unit/engine/land-enterprises.test.ts` for: duty acknowledgement mutating state, a missed duty posting the clawback exactly once, and the breach alert appearing in `buildObservation`.
