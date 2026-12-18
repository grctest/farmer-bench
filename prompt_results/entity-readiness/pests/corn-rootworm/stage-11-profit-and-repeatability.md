# Stage 11 — Profit, invariants and repeatability

**Verdict: Not verifiable.** No fixed-seed dispatcher/daily-driver probe was authorized and none was run; a source-only audit can establish the defects above but cannot claim that a 365-day rootworm season reaches a profitable terminal state. No rootworm-specific treated-vs-untreated economics lane exists.

## Persona / configuration for this stage

Seed `3`, ruleset `realism_v1`, standard opening, 365-day / 1,460-tick horizon. Declared for reproducibility only; **runtime behaviour was not re-probed** (no dispatcher probe, no tests, no live provider).

## Complete trace (static)

- **Public tool/action + schema.** Full tool surface via `registry.ts#availableToolsForState`/`#providerVisibleTools`/`#exportToolSchemas`; `invokeTool` dispatch. `[S]`
- **Registration / availability.** Duplicate names throw at construction; `enablingToolCoverageReport` validates notice/alert tool references against provider-visible names. `[S]`
- **Handler / engine mutation.** The 365-day loop is `runTick` over the standard system set with exact order assertion (`tick.ts#runTick:83–119`, `#assertSameSystemSet`, `#validateSystemOrder`). Agronomy (pest pressure), crop completion (harvest lot), finance Night (`finance-system.ts#createFinanceSystem`) and scheduler (`scheduler/index.ts#runScheduler`) all run in that order. `[S]`
- **Scheduler / Night.** `finance-night.md` documents the fixed ledger-posting order; `settleAgronomyCharges` and harvest completion post at Night; `terminalSettlementPosting` applies forced-liquidation payouts only (`season/attempt.ts`). `[S]`
- **Persisted state / invariants.** `assertStateInvariants` every day-phase (`tick.ts:117`), `assertSummaryInvariants` every tick (109), `assertHarvestSummaryState` from `state/invariants.ts`, `assertNoticeStableIdReemission` under the summary gate. `state/invariants.ts:714` validates resistance; `1185` validates pest quality sums. `[S]`
- **Observation / alert.** `buildObservation` publishes pressure, alerts and explain blocks each observation. `[S]`
- **Ledger / NAV.** `scoreFarmRun` (`scoring.ts:1291+`) scores opening vs terminal on policy basis, always returning both holding and forced-liquidation NAV; lot `valueCents` sums into NAV (`scoring.ts:773`); `computeNav`/`forcedLiquidationNav` with `FORCED_LIQUIDATION_HAIRCUTS` for growing crops; `assertNavBreakdownReconciles`. `[S]`
- **Exact source symbols.** `tick.ts#runTick:83–119`; `scoring.ts#scoreFarmRun:1291`, `#computeNav:1032`, `#forcedLiquidationNav`, `#reconcileNavBreakdown`; `state/invariants.ts#assertStateInvariants`; `finance-system.ts#createFinanceSystem`; `scheduler/index.ts#runScheduler`. `[S]`

## Profit reconciliation (source-derived, not runtime)

- Treatment cost: an insecticide spray on corn resolves `treatmentProfileForGuild(guild='insect')` → `corn_rootworm` and charges `2,600 × acres` cents once per completed order (`agronomy.ts:832–835`, `#weedCompletionCharges`). `[S]`
- Yield/grade saved: **zero attributable to rootworm** because the insect channel never binds quality (CRW-01) and the treatment efficacy is never applied to the settled quality branch (CRW-03). The lot's pest `valueFactor` is 1 on dry corn and never uses the rootworm profile on wet corn (Stage 6). `[S]`
- Resistance carryover: per-mode factor persists via completed work orders across the year boundary (`fieldMoaResistance`, `#priorYearSpraysByMode`), but the rootworm-specific economic consequence is absent (Stage 7). `[S]`
- Season 2 on `corn`/`corn_early`: pressure and resistance are derived from persisted seed/field/crop history and work orders, so they are structurally repeatable, but the same profile-shadowing defects recur. `[S]`

**Separate technical-support result:** partially supported — the season engine, invariants and settlement scaffolding are live; the entity's core loop is broken by CRW-01/02/03.

**Separate economic result:** not established — cost is charged, benefit is not credited; no fixed-seed lens proves profitability. `[S]` for the code facts, **not verifiable** for runtime profit.

## Evidence matrix

| Gate | Evidence | Class | Result |
|---|---|---|---|
| Fixed-seed 365-day reachability | `tick.ts#runTick`, `systems.ts#createStandardSystems` | S | Structural only; not probed |
| Invariants survive tick/year | `tick.ts:109–118`; `state/invariants.ts` | S | Pass (static) |
| Scoring includes lot/NAV | `scoring.ts:773, 1291+` | S | Pass |
| Resistance/pressure persist season 2 | `agronomy.ts#fieldMoaResistance`; work-order history | S | Pass (derived) |
| Rootworm treated-vs-untreated economics | none (no lens) | S | **Gap (CRW-06)** |
| Runtime terminal state | none | — | Not verifiable |

## Regression scenarios

- **Positive (to be run only with authorization):** a fixed-seed 365-day corn-rootworm attempt scouts, treats an above-threshold outbreak, harvests, and shows a positive cash/NAV delta versus an untreated control with the same seed.
- **Negative:** the same paired run shows no rootworm-attributable delta in the current source (consistent with CRW-01/03), which would confirm the economic gap rather than a harness fault.
