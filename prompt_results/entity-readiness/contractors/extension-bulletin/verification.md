# Verification record — extension bulletin

## Persona / run record

- Ruleset `standard`; opening scenario `scripted_farm_year` / `createRun`; horizon 365 days (1,460 ticks). Seed context 1–3 from `docs/reference/scripted-year-baseline.json` (**committed-artifact**: `driver=scripted_farm_year`, `ruleset=standard`, `days=365`, `years=1`, `scenarioSeed=1`). That driver does not call `get_advice`, so no advice runtime result is implied.
- **No runtime probe of any kind was executed.** Dispatcher probe, `bun test`, full check chain and live providers were not run, per contract. `runtime-probed` evidence count: 0.

## Gate coverage

| Gate | Result | Evidence |
|---|---|---|
| Exposed (exactly one entry, phase/domain, provider-visible, schema parity) | Pass with EB-10 | `info-advice.ts:201-212`; `registry.ts:135,452-462,541-543,607-665`; `input-schema-fallbacks.ts:75-91,709-728` |
| Reachable (availability, no hidden prerequisite) | Pass with EB-08 | `registry.ts:519-538`; `dispatcher.ts:486-499` |
| Executed (validation, normalization, idempotency, real handler) | Pass with EB-01 | `dispatcher.ts:1191-1201,1407-1411`; `tool-validation.ts:39-71`; `registry-types.ts:311-339`; `info-advice.ts:213-592` |
| Effective (mutation, decision bridge, sale gates) | Partial (EB-03) | `market-advice.ts:306-388`; `markets-tool-sell-spot.ts:107-133,579-601` |
| Observable / recoverable | Partial (EB-01, EB-05, EB-07, EB-10) | `observe.ts:2281-2290`; `observe-alerts.ts:1579-1601`; `tool-codes.ts:748` |
| Settled / durable | Pass | `info-advice.ts:481-484`; `tick.ts:99-104`; `invariants.ts:152,162,906`; `invariants-extra.ts:1126-1185` |
| Repeatable / economical | Partial; economics not verifiable | `market-advice.ts:168-181`; `labor-system.ts:485-489`; `scoring.md` |

## Symbols / tools verified present (grep)

`PUBLISHED_ADVICE_SOURCES` (`info-network.ts:53`), `adviceSource` (`:137`), `adviceObservation` (`:315`), `adviceQualityMultiplier` (`:376`), `adviceBiasScore` (`:357`), `adviceConflictDiscount` (`:365`), `MIN_ADVICE_ERROR_BAND_MULTIPLIER` (`:276`), `rumourItem` (`:208`), `seededBriefingRumours` (`:254`), `adjustedRiskRate` (`:531`), `infoAdviceToolEntries` (`info-advice.ts:201`), `get_advice` (single registry entry `registry.ts:135`), `AdviceRead`/`adviceReadId`/`recordAdviceRead`/`activeAdviceReads` (`info-state.ts:174,220,230,240`), `makePendingAdviceRequest`/`advanceAdviceNight`/`adviceSaleDecision`/`adviceSaleMemo`/`adviceSignalView`/`chargeAdviceHours`/`adviceOwnerHoursToday` (`market-advice.ts:276,307,371,391,396,142,135`), `advisedVisitCostCents`/`advisedLagDays`/`adviceSubscriptionMultiplier` (`info-subscriptions.ts:165,183,245`), `advisorAdvice` (`advisories.ts:52`), `adviceSource('extension_bulletin')` second-opinion consumer (`consultation.ts:957`), `TOOL_REGISTRY`/`availableToolsForState`/`providerVisibleTools`/`exportToolSchemas`/`toolViewFor` (`registry.ts:401,519,541,607,560`), `validateToolArgs` (`tool-validation.ts:39`), `normalizeToolArgKeys`/`TOOL_ARG_ALIASES`/`isToolAvailableInPhase` (`registry-types.ts:311,231,143`), `invokeTool` (`dispatcher.ts:805`), `isKnownToolCode`/`TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES` (`tool-codes.ts:748,149,588`), `runTick` (`tick.ts:80`), `buildObservation` (`observe.ts:2293`), `postLedgerEntry`/`accountBalanceCents` (`ledger.ts:141,203`), `assertStateInvariants` (`invariants.ts`), `assertAdviceState` (`invariants-extra.ts:1126`), `scoreFarmRun` (`scoring.ts`), `ownerHoursForState` (`scheduler/capacity.ts:344`), `ownerStatusPayload` (`wellbeing-system.ts:433`), `resetAdviceVisitsForYear` (`market-advice.ts:169`).

## Symbols / codes searched and found ABSENT (findings)

- `INVALID_TOPIC`, `DUPLICATE_ADVICE_REQUEST` — absent from `src/farmbench/tools/tool-codes.ts` and all other source files except `info-advice.ts:274,346` (EB-01).
- `adviceReadId`, `read_id` — absent from `get_advice` generated schema keys (`input-schema-fallbacks.ts:671`, `tools/input-schema-fallbacks.json` `tools.get_advice`) though the handler reads them (EB-10).
- No second `get_advice` registration and no subscription covering `extension_bulletin` were found (passes).

## Evidence-class ledger

| Class | Use in this pack |
|---|---|
| source-verified | All stage matrices; all 10 findings; all symbol/line citations above |
| committed-artifact | Persona seeds/horizon only (`scripted-year-baseline.json`) |
| runtime-probed | None |
| historical | `entity-readiness/contractors/market-analyst/` consulted for document format only, not for status |

## What was not verified

No dispatcher invocation, no fixed-seed 365-day `get_advice` loop, no availability-at-runtime check, no actual owner-hour/fatigue delta, no second-season replay, no bundle/NAV recomputation. All such statements are explicitly source-verified structural claims or marked not verifiable.
