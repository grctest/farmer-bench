# Verification — market analyst

## Verdicts

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | Source-verified: exposure, single registration, fixed fee posting, accuracy/bias shaping and honest no-conflict all present; decision bridge, lag, idempotency and advertised content absent. |
| Technical support | **Partially functional** | Source-verified; runtime not re-probed. |
| Economic viability | **Not verifiable** | No authorized fixed-seed advice-led dispatcher probe; no engine-observable decision path to measure. |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | **Pass (with drift)** | One `get_advice` entry (`info-advice.ts:44-54`; `registry.ts:124`), unique names (`registry.ts:432-441`), provider-visible (`registry.ts:520-522`), phase `*`, schema admits `source`/`topic` but not `sourceId`/`source_id` (MA-07). |
| Reachable | **Pass** | `availableToolsForState` applies no hidden predicate (`registry.ts:498-517`); only cash/hour guards inside handler (`info-advice.ts:119-141`); no capacity/inventory/certification gate. |
| Executed | **Pass (with defect)** | Dispatcher validates/normalizes (`tool-validation.ts:39-71`, `registry-types.ts:276-317`, `dispatcher.ts:1385-1389`) and handler posts real ledger/cash (`info-advice.ts:205-252`); no idempotency by day/topic (MA-03); no scheduler/Night system for advice. |
| Effective | **Fail** | Observation never changes a sale, NAV or standing (MA-01); advertised spike/shock/basis/HTA/options/reputation content absent (MA-04). |
| Observable + recoverable | **Partial** | Rejection data specific (`info-advice.ts:103-141`), posting in observation (`observe.ts:1898-1902`); static `adviceSignal` misleads (MA-06); no stale/duplicate/phase codes (MA-07). |
| Settled + durable | **Partial** | Single fee posts balanced and survives tick/year boundary (`info-advice.ts:208-224`, `invariants.ts:699-700`, `scoring.ts:508`); duplicates recharge (MA-03); visit counter drifts (MA-09). |
| Repeatable + economical | **Not verifiable** | Mechanically repeatable, but no second-cycle semantics (MA-02) and no measured value; runtime not re-probed. |

## Source symbols opened and callers searched

| Requirement (prompt §4) | Verified |
|---|---|
| `info-network.ts#PUBLISHED_ADVICE_SOURCES`, `#get_advice` concept, `info-advice.ts#infoAdviceToolEntries` | Read `info-network.ts:48-140` (analyst row `:109-118`); `info-advice.ts:44-276`. No `get_advice` engine helper exists; the tool handler is the only `get_advice` implementation. |
| `reputation.ts#COUNTERPARTY`, `negotiation.ts#counterpartyKind` | `reputation.ts:18-28,43-69,103-113,226-266`; `negotiation.ts:187-239` (kind copied at `:224` from profile; union at `advanced-systems-state.ts:70`). |
| `registry.ts#exportToolSchemas` | `registry.ts:586-645`; schema cache built from `providerVisibleTools()` (`:520-522`); `input-schema-fallbacks.json` `tools.get_advice`. |
| `observe.ts#buildObservation`, `tick.ts#runTick`, `ledger.ts#postLedgerEntry` | `observe.ts:1669-1904` (sales slice at `:1746`); `tick.ts:80-106`; `ledger.ts:132-211`. |
| `scoring.ts#scoreFarmRun`, `invariants.ts#assertStateInvariants` | `scoring.ts:508,635,813-835`; `invariants.ts:699-700,967-968`. |
| Caller searches | `get_advice` (`info-advice.ts` only), `adviceVisits` (`info-advice.ts`, `state/types.ts`, `info-economy.ts`), `ADVICE_FRESHNESS_DAYS`/`advisedLagDays`/`offsetInfoDays` (labels only), `adjustReputation`/`reputationPriceMultiplier` (no advice caller), `market_analyst` (table, subscription, observe-views metadata). |
| Rollback / duplicate registration / schema parity / caller economics / units / IDs / phase-horizon / tick persistence | Checked: rejected branches return `state` unchanged; `TOOL_BY_NAME` uniqueness; `source`/`topic` admitted but alias drift; fee not caller-adjustable; integer `costCents`; one source id; phase `*`; ledger/cash survive `runTick`. |

## What was NOT verified

- No `bun test`, no `bun run check`, no full check chain, no lint/typecheck invocation.
- No dispatcher probe (`invokeTool` via a fixed-seed session) — **not authorized**; runtime is **not re-probed**. No "tool call succeeded" claim is made.
- No live model provider, no `farmbench run`/`season` invocation.
- No source, test, catalog, config, `lat.md/` or sibling output folder was modified.

## Evidence-class ledger

| Claim | Class |
|---|---|
| Analyst row values, single tool registration, handler writes, fee posting, noise/fidelity math, caller scans, absence of decision consumer | **source-verified** (current `src/` file/symbol reads) |
| 365-day / 1,460-tick horizon, standard ruleset, seeds 1–3 profitability for `scripted_farm_year` | **committed-artifact** (`docs/reference/scripted-year-baseline.json`); not proof of this entity or current source behavior |
| F-01/F-03/F-04/F-05/F-06 lineage and prior verdicts in `agent-sales-readiness-v2/**`, `agent-readiness-v6/price-forecast-marketer-farmer/**` | **historical**; IDs preserved only, status re-derived |
| Any dispatcher/sale result under a fixed seed | **not present** — no **runtime-probed** evidence in this audit |

## Persona record

- Ruleset: `standard` (default; no `realism_v1` overrides used).
- Opening scenario: `createRun` / `scripted_farm_year` opening state; advisor-free baseline.
- Horizon: 365 days / 1,460 ticks; one crop year.
- Seeds: 1–3 referenced only through the committed reference artifact; seed 1 profitability is **not** assumed to prove this provider, and no seed's profitability is attributed to advice.
- Agent posture: buy one analyst read, pay 50,000¢, wait the advertised 1-day lag, spend 0.25 owner-hours, apply 0.60/0.10 to the advice, reconcile fee against cash/NAV, and attempt a spot or basis/HTA/options sale. The last step is the one the current engine cannot execute from the advice.
