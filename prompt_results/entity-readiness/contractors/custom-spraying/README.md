# The custom-spraying contractor (FarmBench individual-entity audit)

Scope: only the `spraying` custom-hire service ("Custom spraying") and the systems that make one hire cycle work end to end (quote → booking → enabling `spray_field` → Night settlement → NAV/standing). Source-first audit re-derived from the current `src/` and `lat.md/` tree on 2026-12-28.

## Verdict

**Fully functional (technical); economic viability not established.**

All findings identified by the 2026-12-28 audit (F0–F12) are now implemented and verified by targeted tests. The booked no-rig spraying loop completes through `spray_field` and settles without forfeiture (F0), the immediate `hire_contractor` spraying path runs the same gate chain as `spray_field` (F1), the published quote equals the locked rate (F2), observation and alerts cover booked spraying windows (F3), `spray_field` validates its `bookingId` before consuming stock (F4), observation/shared-market quotes share the market context (F5–F6), the nine-week booking horizon and eight-week quote surface are enforced (F7), humidity and leaf-wetness conditions cut as label reasons (F8), the closed `hire_contractor` schema admits every handler-read key (F9), in-flight spraying bookings defer instead of forfeiting (F10), `nextAvailableWeek` fits the requested crew-days (F11), and `lat.md/scheduler.md` matches settlement (F12). See "Implementation status" appended to [findings-and-fixes.md](findings-and-fixes.md).

- **Technical support:** Complete for the audited service. The quote curve, seeded capacity pool, capacity-checked booking, 25% forfeiture, standing deltas, `ENABLING_TOOL_REQUIRED` gating, bound `spray_field` execution, observation/alert coverage, ledger/NAV settlement and standing persistence are present and verified.
- **Economic result:** Not established. No fixed-seed 365-day run was authorised or executed. The 900¢/acre reference rate and one seed cannot establish entity profitability. Source arithmetic only; proposed probe frame below.

## Evidence frame (recorded for any future probe)

| Item | Value |
|---|---|
| Seed | `audit-custom-spray-001` (proposed; not executed) |
| Ruleset / label policy | Standard defaults (`labelPolicy` standard, `allowExternalLabor: true`) |
| Opening scenario | Standard shipped opening (`engine/scenario.ts#buildStartingState`) |
| Horizon | 365 crop days / 1,460 ticks, 4 phases/day |
| Evidence class | `source-verified` for all current claims; no `runtime-probed` or `committed-artifact` claims were used to establish current status |

## Findings at a glance

| ID | Severity | Finding |
|---|---|---|
| F0 | Critical | A booked `spraying` window cannot be fulfilled without an owned spray-capable machine/operator; `spray_field` ignores contractor crew-days, so a no-rig farm refuses/queues and then forfeits 25% + −3 standing |
| F1 | High | Immediate `hire_contractor` spraying with `productId` + `rateLPerAcre` is a second application path that bypasses `workWindowBlock`, drift, threshold, max-rate, duplicate-pass and certified-operator gates |
| F2 | High | Published contractor quote (adjusted remainder) differs from the rate locked at booking (raw quote); a trusted farm is quoted below the handler's offer floor and gets `VALIDATION_ERROR` |
| F3 | Medium | Booked spraying windows have no observation alert and no `nextEnablingTool: spray_field`; the spraying quote strip also omits `nextAvailableWeek`/`nextWeekWithCapacity` |
| F4 | Medium | `spray_field` does not validate `bookingId` at creation; a typo/cross-field id is only detected as a Night forfeiture after the chemical has been consumed |
| F5 | Medium | Observation spraying quotes omit `yearIndex`, the arena NPC share and immediate-hire marker drawdown, diverging from `get_contractor_market` after year one / in an arena |
| F6 | Medium | `get_shared_market`'s `contractorCapacity` block omits the arena NPC share and marker drawdown and disagrees with its own `contractor.weeks` block |
| F7 | Low | The booking scan/horizon is 8 weeks, not the prompt's 9 weeks; published docs and tests specify 8 weeks |
| F8 | Low | No humidity or leaf-wetness spray gate exists in `ApplicationConditions`; only wind/temperature/inversion/rainfast are evaluated |
| F9 | Low | `hire_contractor` has no hand-written schema; the generated fallback omits handler-read keys such as `expiredStockOverride` and combine settings |
| F10 | Medium | `settleDueContractorBookings` forfeits an unfulfilled spraying booking on its due Night; unlike plant/drill there is no awaiting-enablement deferral, so an in-flight/queued `spray_field` still incurs 25% + −3 |
| F11 | Low | `contractorMarketView` publishes `nextAvailableWeek` as the first week with ≥1 free crew-day, not the first week able to absorb the requested crew-days |
| F12 | Low | `lat.md/scheduler.md` says settlement "defers unperformed harvest/spray work", but current code forfeits unperformed spraying |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-discovery.md](01-identity-discovery.md)
- [02-effect-vs-record.md](02-effect-vs-record.md)
- [03-seasonal-capacity.md](03-seasonal-capacity.md)
- [04-booking-capacity.md](04-booking-capacity.md)
- [05-pricing-rate-reputation.md](05-pricing-rate-reputation.md)
- [06-enabling-gates.md](06-enabling-gates.md)
- [07-cancellation-failures.md](07-cancellation-failures.md)
- [08-dependencies.md](08-dependencies.md)
- [09-settlement-nav.md](09-settlement-nav.md)
- [10-standing.md](10-standing.md)
- [11-observation.md](11-observation.md)
- [12-profit-repeatability.md](12-profit-repeatability.md)

## In scope / out of scope

In scope: `spraying` service ID and catalog entry, pool seeding, demand curve, quote surface, 8-week booking and 9-week-ahead scan question, rate curve and ceiling, reputation allocation, 25% forfeiture, `ENABLING_TOOL_REQUIRED`, bound `spray_field` execution, label/PHI/REI/pollinator gates on the real application, ledger/NAV and standing persistence.

Out of scope: owned-sprayer acquisition/management, pesticide programme design, pollinator strategy, other contractor services (except where the shared capacity model or settlement affects spraying), and whole-farm profitability.

## Method

- Read all non-test Markdown under `lat.md/` plus root `README.md` and `CHANGELOG.md` before forming findings.
- Starting point: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring/invariants.
- No source, test, catalog, config or `lat.md/` file was modified. No prompt was executed concurrently. No `probes/` or `prior/` directory existed in this folder; none was created.
- No fixed-seed public-dispatcher probe was run because the prompt makes one optional only with explicit operator authorization and none was supplied.

## Post-implementation note (2026-12-31)

The original 2026-12-28 audit evidence above is retained verbatim. All findings F0–F12 are now implemented and verified by targeted tests. Per-finding file/symbol changes and test names are recorded in the "Implementation status" section appended to [findings-and-fixes.md](findings-and-fixes.md); the exact commands and results are in [verification.md](verification.md). No finding remains open, partial or deferred.
