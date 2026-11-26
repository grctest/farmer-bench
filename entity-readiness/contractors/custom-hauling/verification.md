# Verification — `hauling` custom-hire audit

## Scope and method

- Prompt executed exactly as written: `/workspace/farmer-bench/plan-prompt/contractors-03-custom-hauling.md`.
- Workspace: `/workspace/farmer-bench` only. Deliverables written only to `entity-readiness/contractors/custom-hauling/`. No sibling folders touched. No source, test, catalog, config or `lat.md/` files modified.
- Contract reads: all non-test `lat.md/*.md` (64 files, excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md`, `CHANGELOG.md`. Current map used: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. `plans/` and `deferred/` were not used for status.
- Source-first: findings were formed from current `src/` before consulting prior audits; prior reports contributed no status claims.
- **Prohibited actions not performed:** `bun test`, the full check chain, live model providers, dispatcher probes. Runtime behaviour was **not re-probed**.

## Persona / evidence register

| Item | Value |
| --- | --- |
| Seed | `hauling-audit-fixed-seed-20261125` (recorded for reproduction only — no run executed) |
| Ruleset | `standard` (default; no runtime verification) |
| Opening scenario | Default `createRun` one-year farm; field required for booking, external labour allowed by default (`labour-management.ts#externalLaborAllowed` :128–130) |
| Horizon | 365 days / four phases; phase clock `tick.ts#runTick` :80–104 |
| Labels used | source-verified (current `src/`), committed-artifact (current `lat.md/`, README, CHANGELOG), runtime-probed (none), historical (none) |

## Gate matrix

| Stage | Exposed | Reachable | Executed | Effective | Observable + recoverable | Settled + durable | Repeatable + economical | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Identity/discovery | Pass | Pass | n/a | Pass | Partial (CH-06) | n/a | n/a | Partially functional |
| 2 Recorded-only behavior | Pass | Pass | Pass | Pass (no field effect) | Fail (CH-04) | Pass | Partial | Partially functional |
| 3 Seasonal windows | Pass | Pass | Pass | Pass | Partial (CH-05) | n/a | Partial | Partially functional |
| 4 Booking/capacity | Pass | Partial (CH-01, CH-08) | Pass | Pass | Pass | Partial (CH-13) | Partial | Partially functional (Critical) |
| 5 Pricing/reputation | Pass | Pass | Pass | Partial (CH-02, CH-09, CH-11) | Pass | Partial (CH-02) | Partial | Partially functional (High) |
| 6 Enabling gates | Pass | Pass | Pass | Pass (no bypass) | Fail (CH-04) | Pass | Partial (CH-12) | Partially functional |
| 7 Cancellation/failures | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Mostly functional |
| 8 Cross-entity | Pass | Pass | Pass | Pass | Partial (CH-04, CH-13) | Pass | Partial | Partially functional |
| 9 Settlement/NAV | Pass | Pass | Pass | Partial (CH-02) | Pass | Partial (CH-01, CH-07) | Partial | Partially functional |
| 10 Standing | Pass | Pass | Pass | Partial (CH-03) | Pass | Pass | Partial | Partially functional |
| 11 Observation/next tool | Pass | Pass | n/a | n/a | Fail (CH-04, CH-13) | n/a | Partial | Partially functional |
| 12 Profit/invariants | Pass | Pass | Pass | Partial (CH-02) | Partial | Partial (CH-07) | Unverified at runtime | Partially functional |

## Verified implementation chain (source-only)

```
TOOL_REGISTRY (registry.ts:380–429)
  → providerVisibleTools / exportToolSchemas (:520–522, :586–644)
  → availableToolsForState / phase filter (:498–517; dispatch list :480–482)
  → validateToolArgs / normalizeToolArgKeys (tool-validation.ts:39–71; registry-types.ts:276–317)
  → invokeToolCore handler (dispatcher.ts:1384–1407)
  → hire_contractor invoke (machinery.ts:894–1424)
  → bookContractor / contractorWeekQuote / contractorRate
       (contractor-capacity.ts:265–318, :229–256; commercial-helpers.ts:8–18)
  → scheduled contractor_booking (machinery.ts:1149–1164)
  → Night: labor-system runNightDomainPasses :606–611
       → coop-system settleDueContractorBookings :402–515
       → contractorBookingFieldEffect :320–399 (hauling: no-op at :398)
       → postLedgerEntry contractor_expense/cash :480–492
  → observation (observe.ts#buildObservation :1713–1828; observe-views.ts:2372–2384)
  → scoring NAV (scoring.ts:506–508, :1015–1027) + invariants (invariants.ts:699–700)
  → cancellation (machinery.ts:1437–1503) + reputation (reputation.ts:119–151)
```

## Caller / wiring checks performed

| Check | Result |
| --- | --- |
| Duplicate registrations | None — `TOOL_REGISTRY` asserts unique names at construction (`registry.ts:432–441`); `hauling` appears once in `CONTRACTOR_SERVICES` (`machinery.ts:92–102`) |
| Schema parity | Provider schema admits all handler actions/aliases except `booking_id` (CH-10); `acres` is `{type:'number'}` with no integer constraint (CH-01) |
| Caller-controlled economics | Offer cannot create capacity (`contractor-capacity.ts:274` ignores `offeredRateCents`); below-quote rate rejected (`machinery.ts:1115–1129`); default quote is 10× low (CH-02) |
| Units / integers | Crew days integral :1092, :1193; locked cost non-integer possible (CH-01); `rateCents` cents/acre vs `ratePerAcre` dimes (CH-02) |
| ID uniqueness | Booking sequence loop avoids collisions (`machinery.ts:1135–1143`); delivery ids separate `logistics.ts#nextDeliveryId` :406–416 |
| Phase / horizon | Declared `M/A/E` :891; enforced only in provider offer (CH-08); `startDay`/`endDay` bounded to 1..365 :1033–1063; due-year rollover :1131–1134 |
| Tick persistence | `runTick` runs systems then asserts invariants (`tick.ts:88–99`); ledger cash equals finance cash (`invariants.ts:699–700`) |
| Rollback / idempotency | Failed booking returns unchanged state :1100–1109 / :1201–1210; cancellation unknown id returns unchanged :1443–1449; Night notice-id dedupe `coop-system.ts:417–418` |
| Unwired helpers / notices | `axleLimitLb` imported but uncalled (CH-12); `ContractorBooking.cancellationPenaltyCents` unused (CH-11); `profit-opportunities` notice misleads (CH-04) |

## Claims explicitly NOT verified

- No dispatcher/provider call was executed; no claim of runtime tool success or failure.
- No fixed-seed 365-day season was run; terminal-state reachability and seed profitability are unverified.
- No claim that a specific seed is profitable or unprofitable for `hauling`; the 700¢ base is a reference rate, not evidence of entity profitability.
- `contractorSource` runtime values (`npc_arena` / `seeded_regional_market`) were not observed; only the source predicate (`advanced-systems.ts:1808–1811`) was verified.
- The real elevator/haul delivery path was examined only where the `hauling` hire depends on it; its full CDL/farm-exemption and weight gates were not audited beyond CH-12.

## Final verdict

| Scope | Verdict |
| --- | --- |
| Overall | **Partially functional** |
| Technical support | Partially supported — service, capacity model, booking, cancellation and Night settlement are wired; CH-01, CH-02, CH-03 and CH-04 remain |
| Economic viability | Not verifiable at runtime; source shows a 10× default undercharge (CH-02) and an omitted NAV liability (CH-07) |

Finding counts: **1 Critical (CH-01), 3 High (CH-02, CH-03, CH-04), 4 Medium (CH-05–CH-08), 5 Low (CH-09–CH-13)**.
