# Custom baling contractor — FarmBench individual-entity audit

## Persona and evidence policy

| Item | Value |
|---|---|
| Audited entity | `baling` custom-hire service ("Custom baling"), operation `bale_straw` |
| Seed | `farmbench-audit-baling-2026` (fixed, declared for this audit) |
| Ruleset | `standard` (whole-field/herd behavior; default per `README.md:13`) |
| Opening scenario | default/baseline opening (no named scenario override; `src/farmbench/engine/scenario.ts`) |
| Horizon | 365 days / one crop year, four phases per day |
| Runtime probes | **None.** Dispatcher probes were not authorized. Runtime behavior is **not re-probed**. No `bun test`, no full check chain, no live provider. |
| Evidence classes | **source-verified** (current `src/` read this audit), **committed-artifact** (dated docs/CHANGELOG; not proof of current behavior), **runtime-probed** (none here), **historical** (prior reports; IDs/probes only). |

No claim of runtime success is made. Source-derived arithmetic is used only to establish what code does or cannot do.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the `baling` service is exposed once, reachable, dispatched, settled and recorded-only, but honouring reputation, agent-input integer safety, observation disclosure and some capacity reads are defective. |
| Economic | **Not verifiable** — source proves a pure NAV cost with no feed asset created (by design), but no fixed-seed 365-day runtime run was executed; one seed/reference profitability cannot establish entity profitability. |

## Findings summary

Critical 1 · High 2 · Medium 3 · Low 2.

| ID | Rank | Title |
|---|---|---|
| CB-01 | Critical | Fractional `acres` reaches a safe-integer ledger posting: `HARNESS_ERROR` now, Night-tick crash on future booking |
| CB-02 | High | +2 honouring reputation is never applied to a settled future booking |
| CB-03 | High | Hired baling charges the farm's own machine wear and fuel |
| CB-04 | Medium | Observation/alerts do not disclose the recorded-only bale cost, curing window or next enabling action |
| CB-05 | Medium | `get_contractor_market` publishes unadjusted capacity, disagreeing with `get_machinery_status` |
| CB-06 | Medium | Expired/defeferred contractor bookings are dropped without the 25% penalty |
| CB-07 | Low | `ContractorBooking.cancellationPenaltyCents` and `offeredRateCents` are dead/misleading seams |
| CB-08 | Low | Booking capacity context ignores `dueYearIndex` (cross-year capacity leakage) |

## Index

- `stage-1.md` — Identity, service ID and discovery
- `stage-2.md` — What it does versus what it only records
- `stage-3.md` — Seasonal capacity windows
- `stage-4.md` — Booking, lead time and capacity
- `stage-5.md` — Pricing, rate curves and reputation
- `stage-6.md` — Quality of service and enabling-tool gates
- `stage-7.md` — Cancellation, penalties and failure modes
- `stage-8.md` — Interaction with fields, herds, machines and staff
- `stage-9.md` — Settlement and ledger/NAV
- `stage-10.md` — Standing and reputation consequences
- `stage-11.md` — Observation and the next enabling tool
- `stage-12.md` — Profit, invariants and repeatability
- `findings-and-fixes.md` — ranked findings, exact fixes, positive/negative regressions
- `verification.md` — gate matrix, evidence classes, what was and was not verified

## Trace spine (shared by all stage documents)

`TOOL_REGISTRY` (`tools/registry.ts:380`) → `providerVisibleTools`/`exportToolSchemas` (`registry.ts:520,586`) → `availableToolsForState` (`registry.ts:498`) → `validateToolArgs` (`runner/tool-validation.ts:39`) → `normalizeToolArgKeys` (`tools/registry-types.ts:276`, called at `runner/dispatcher.ts:1387`) → `invokeTool` (`runner/dispatcher.ts:798,881`) → handler (`tools/registry/machinery.ts:885-1505`) → engine mutation (`engine/contractor-capacity.ts`, `engine/coop-system.ts`) → scheduler/Night (`engine/labor-system.ts:606`, `engine/tick.ts:80`) → observation (`engine/observe.ts`, `engine/observe-views.ts:2372`) → ledger/scoring (`engine/ledger.ts:132`, `engine/scoring.ts:813`) → invariants (`engine/state/invariants.ts`).
