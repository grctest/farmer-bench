# field_entrance — FarmBench individual-entity audit

Audit of the `field_entrance` infrastructure asset (the gate point where a lane
meets a field; annual due day 180) for
`prompts/plan-prompt/infra-04-field-entrance.md`. Re-derived from the current
tree on 2026-12-29. Static, source-first audit: no `bun test`, no full check
chain, no live model provider and no fixed-seed dispatcher probe were run.

## Fixture (declared, not executed)

| Field | Value |
|---|---|
| Seed | `field-entrance-audit-2026` (fixed, for an authorized follow-up probe) |
| Ruleset | default `resolveRunConfig` (one realism mode, no profile overrides) |
| Opening scenario | `buildStartingState(catalog)` (standard opening) plus one registered `field_entrance` (id `field-entrance-audit`, field scope `F-001`) — no opening scenario ships a `field_entrance` |
| Horizon | 365 days (yearIndex 0, day 1–365, 4 phases/day, 1460 ticks); a second year for the persistence question |

## Verdict (audit, 2026-12-29)

**Partially functional.**

- **Technical support: partial.** `field_entrance` is a bound, uniquely
  identified, provider-visible infrastructure kind with the 180-day due day,
  100,000c registration basis, seeded inspection risk, Night failure roll,
  failure/due notices, field blocking, work-order pause/resume, direct repair,
  storm/flood damage, observation and NAV all wired to live callers. The loop
  nevertheless breaks in several places: the annual overdue clock adds a full
  year after any inspection (FE-01); a failed field-scoped entrance blocks the
  `construct` work order meant to repair it (FE-02) and completion mutates
  nothing (FE-03); assets never decay in condition (FE-04); the persisted
  general field derate has no reader (FE-05); a blocked-field queued order is
  silently skipped (FE-07); and re-inspecting a failed asset can return
  `OK`/`failed:false` (FE-08).
- **Economic result: not viable on source-derived arithmetic (not re-probed).**
  Registration is 100,000c (irreversible; disposal posts no cash), repair is 15%
  (15,000c), inspection is free, and a healthy entrance changes no service
  factor (factor 1 with or without the asset). The asset is a pure liability
  with no positive production, access, storage, housing, power or theft benefit;
  the rational policy is never to register it (FE-06).

## Verdict (post-implementation, 2026-01-01)

**Fully functional; all 16 findings implemented and verified.**

- **Technical support: complete.** Every finding in
  `findings-and-fixes.md` (FE-01 … FE-16) is fixed at the root cause and
  covered by `tests/unit/field-entrance-entity-readiness.test.ts` (20 tests,
  all passing). The annual overdue clock is year-aware; a failed entrance no
  longer blocks its own `construct` order and blocked-field bookings/queued
  orders expose the repair path; construct completion applies the 10-point gain
  once; infrastructure assets wear on the 30-day cadence; the persisted
  general field service factor is consumed by agronomy and a healthy drainage
  asset confers the +5% uplift; re-inspection is state-derived; the status
  countdown and observation rows agree; the inspection draw is year-scoped;
  dispose clears the derate; construct repair clears the notice stamp; storm
  notices quote the asset write-down; same-day registrations do not collide;
  and flood exposure stays at the published 15% cap.
- **Economic result: no longer a pure liability.** A healthy `field_entrance`
  now confers a persisted +5% agronomy uplift through
  `field.infrastructureServiceFactor`, and disposal posts condition-priced
  salvage proceeds to cash, so registration is a service acquisition rather
  than a dead cost. It remains a capital asset whose registration cost is
  100,000c with a 15% repair cost per failure.

No finding remains blocked or deferred.

## Evidence classes used

- `source-verified` — every claim in this report; derived by reading the current
  `src/` and `lat.md/` tree.
- `runtime-probed` — none. No fixed-seed dispatcher probe was authorised.
- `committed-artifact` — referenced only where an existing test encodes a
  behaviour (e.g. `tests/unit/r45-agent3-due-date.test.ts`); it is not used as
  proof of current runtime behaviour.
- `historical` — prior report text was discarded; this audit re-derives from
  source.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-registration.md](01-identity-registration.md)
- [02-inspection-condition.md](02-inspection-condition.md)
- [03-night-failure-notices.md](03-night-failure-notices.md)
- [04-field-blocking.md](04-field-blocking.md)
- [05-build-repair.md](05-build-repair.md)
- [06-enterprise-interaction.md](06-enterprise-interaction.md)
- [07-storm-flood-weather.md](07-storm-flood-weather.md)
- [08-observation-alerts.md](08-observation-alerts.md)
- [09-nav-scoring.md](09-nav-scoring.md)
- [10-failure-recovery.md](10-failure-recovery.md)
- [11-profit-repeatability.md](11-profit-repeatability.md)

## Method

- Read the non-test `lat.md/` docs for land/water, scoring, finance Night,
  environmental systems, machinery/labor, state model, invariants, simulation,
  tool catalog/plumbing/tools, plus root `README.md` and `CHANGELOG.md`.
- Traced the public surface from `TOOL_REGISTRY` through
  `providerVisibleTools` / `exportToolSchemas`, `availableToolsForState`,
  `validateToolArgs` / `normalizeToolArgKeys` and `invokeTool`, then
  handler → engine mutation → scheduler/Night → observation → ledger/NAV →
  invariants.
- Counted identifier occurrences across `src/` to distinguish live callers from
  write-only helpers (e.g. `field.infrastructureServiceFactor`).
- Ran only read-only `rg`/`sed`/`cat` inspection commands. Nothing under
  `src/`, `tests/`, catalogs, config or `lat.md/` was modified.
