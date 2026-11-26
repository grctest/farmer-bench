# Custom trucking (`trucking` hire service) — individual-entity audit

Audit of one hireable service, `trucking`, against the current source tree. All claims are **source-verified** from `src/` unless explicitly marked **committed-artifact** or **historical**. No dispatcher probe, `bun test`, full check chain, or live provider was run, so **runtime behavior is not re-probed** and no runtime success is claimed.

## Persona and evidence frame

- Entity: the `trucking` custom-hire service only (service id `trucking`, operation `haul`), distinct from `hauling`, elevator `scheduleHaul`/`haul_load`, owned trucks/operators, `combine_harvest`, `till` and `plant`.
- Seed: no fixed-seed dispatcher run was authorized; source-derived helpers use the session seed (`context.seed`, fallback `'farmbench'`). Seed-parameterized arithmetic (pool 50 × 0.85–1.15, Gaussian peak week 31 / spread 3) is source-verified but **not runtime-probed**.
- Ruleset: `standard` (default per root `README.md`). Opening scenario: default farm state; horizon: 365 days / 1460 phase ticks.
- Prior audits were consulted only after source findings were formed, to check ID/probe conventions. The sibling `custom-hauling` audit uses CH-xx IDs; this audit uses CT-xx IDs.

## Verdicts

| Scope | Result |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the service is registered once, provider-visible, and its capacity/rate/cancellation math is live; multiple material gaps remain (harness-fault input, shadow cash-sink path, missing reputation gain, hidden machine/fuel charge, undisclosed recorded-only semantics, off-NAV pending liability). |
| Economic result | **Not verifiable** from source alone (no runtime probe). Source-derived defects show a 10× default-quote undercharge, a caller-overpay path, and a pending booked cost excluded from NAV until Night. |

## Finding counts

Critical 1 · High 5 · Medium 6 · Low 5 · total 17. See `findings-and-fixes.md`.

## Stage documents

| Stage | File | Gate summary |
|---|---|---|
| 1 | [stage-1-identity-and-discovery.md](stage-1-identity-and-discovery.md) | Exposed/Reachable mostly pass; discovery via shared market incomplete |
| 2 | [stage-2-recorded-only-behavior.md](stage-2-recorded-only-behavior.md) | Effective fails (hidden machine wear/fuel); disclosure fails |
| 3 | [stage-3-seasonal-capacity-windows.md](stage-3-seasonal-capacity-windows.md) | Source arithmetic correct; peak exhaustion returns specific code |
| 4 | [stage-4-booking-and-capacity.md](stage-4-booking-and-capacity.md) | Integer-acre guard missing → harness fault; scan uses raw capacity |
| 5 | [stage-5-pricing-and-reputation.md](stage-5-pricing-and-reputation.md) | Curve correct; quote unit 10× below curve; caller rate accepted |
| 6 | [stage-6-enabling-gates.md](stage-6-enabling-gates.md) | Hire does not bypass delivery gates; axle helper unwired |
| 7 | [stage-7-cancellation-and-failures.md](stage-7-cancellation-and-failures.md) | Penalty and −3 live; no phantom receivable |
| 8 | [stage-8-cross-entity-interaction.md](stage-8-cross-entity-interaction.md) | Field unchanged; distinct from other services |
| 9 | [stage-9-settlement-and-nav.md](stage-9-settlement-and-nav.md) | Ledger posts once at Night; pending liability off NAV; +2 missing |
| 10 | [stage-10-standing-and-reputation.md](stage-10-standing-and-reputation.md) | Score persisted and read; +2 only on immediate path |
| 11 | [stage-11-observation-and-enabling-tool.md](stage-11-observation-and-enabling-tool.md) | Bookings visible; quotes/recorded-only/next tool not disclosed |
| 12 | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | Repeatability source-plausible; profitability not verifiable |

Supporting: `findings-and-fixes.md`, `verification.md`.

## Trace baseline (all stages)

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:380`) → `providerVisibleTools` (`:520`) / `exportToolSchemas` (`:586`) → `availableToolsForState` (`:498`) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:276`) → `invokeTool` (`runner/dispatcher.ts:798`) → `hire_contractor` handler (`tools/registry/machinery.ts:894`) → `bookContractor` / `settleDueContractorBookings` (`engine/contractor-capacity.ts:265`, `engine/coop-system.ts:402`) → scheduler/Night (`engine/labor-system.ts:606`, `engine/tick.ts:80`) → observation (`engine/observe-views.ts:2372`, `engine/observe.ts:1504`) → ledger/NAV (`engine/ledger.ts:132`, `engine/scoring.ts:635`, `:813`) → invariants (`engine/state/invariants.ts:103`).
