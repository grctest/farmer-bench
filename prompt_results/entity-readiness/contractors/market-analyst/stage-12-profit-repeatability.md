# Stage 12 — Profit and repeatability

## Stage verdict

**Not verifiable.** From source alone I can prove the 50,000¢ cost posts and that a second request is mechanically possible, but I cannot prove economic value: the observation is never consumed by a decision path, and no fixed-seed advice-led dispatcher probe was authorized or run. Neither the committed reference profitability nor a single seed establishes this provider's profitability.

## Persona question

Does a correctly timed sale in a fixed-seed season justify the 50,000¢, including a low-accuracy report? Does a second request work with fresh advice and a new 1-day lag? Report technical support and economic viability separately.

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice source=market_analyst`, repeatable call `info-advice.ts:44-54` | source-verified |
| Registration / availability predicate | phase `*`, no capacity, cash/hour guards only `registry.ts:498-517`, `info-advice.ts:119-141` | source-verified |
| Handler | cost derived `info-advice.ts:113-118`; observation `:204,270` | source-verified |
| Engine mutation | cash -50,000 per call `:205-232`; no persisted value to monetize `:225-252` | source-verified |
| Scheduler / Night caller | no advice system `tick.ts:26-43` | source-verified |
| Persisted state + invariants | `adviceVisits` counter only `state/types.ts:231` | source-verified |
| Observation / alert | no advice opportunity in `visibleProfitOpportunities` (`observe.ts:1731-1745`) | source-verified |
| Ledger / NAV settlement | `computeNav` cash line `scoring.ts:508`; fee per call `info-advice.ts:205-224` | source-verified |
| Reference artifact | `docs/reference/scripted-year-baseline.json` (`driver=scripted_farm_year`, `ruleset=standard`, `days=365`, `years=1`, seeds 1–3) | committed-artifact |
| Exact source symbols | `scoreFarmRun`, `computeNav`, `postLedgerEntry`, `visibleProfitOpportunities` | source-verified |

## Full trace

**Public tool / action / registration.** The tool is callable in every phase with no capacity limit, so a "second request" is mechanically available (subject to cash and owner hours). There is no cooldown and no fresh-advice gate: a second identical call on the same day is possible and charges again (MA-03). A genuine "fresh advice with a new 1-day lag" day-over-day request is also mechanically possible, but since lag never delays delivery (MA-02), the second request has no distinct timing semantics.

**Handler and economics.** Each call debits 50,000¢ (`info-advice.ts:113-118,205-224`) and returns a noisy scalar (`:204,270`). The committed reference artifact proves only that `scripted_farm_year` is profitable on some seeds and not others under the standard ruleset; it does not exercise the analyst or attribute profit to advice. The source table itself labels accuracy/bias "provisional and unverified" (`info-network.ts:41-46`), and no calibration domain covers advice (MA-08). Therefore the value side of the equation is unmeasured.

**Engine mutation / settlement.** Cash decreases by 50,000 per call; NAV decreases by the same amount (`scoring.ts:508,813-835`). Because `adviceVisits` is the only persisted effect and no sale reads the observation, the engine cannot compute an advice-attributable return. A low-accuracy report costs exactly the same as a good one.

**Observation / repeatability.** `visibleProfitOpportunities` (`observe.ts:1731-1745`) has no advice-led sale entry, so a text-only agent is never offered the decision that would justify the fee. The `sales.marketing.adviceSignal` slice (`observe-views.ts:919-951`) has `enablingTool: get_marketing_plan`, not a sale tool.

**Separate results.**
- **Technical support:** Partially functional — the purchase path is repeatable and settles, but the advertised lag/freshness/idempotency mechanics that would make a second cycle meaningful are absent.
- **Economic viability:** Not verifiable from source-only. Structural signal is negative: with no consumption path (MA-01), no measured band (MA-08), and an unavoidable 50,000¢ per call, there is no engine-observable mechanism by which the analyst pays for itself. This is a structural observation, not a profitability measurement.

## Positive and negative regression scenarios

- **Positive (requires authorized runtime):** With a fixed seed, standard ruleset, 365-day horizon, run a paired lifecycle: advice-led vs. naive. Assert the advice-led run's NAV delta exceeds 50,000¢ on a profitable seed and that the decision basis is recorded in a ledger memo; assert a second day-over-day request has a distinct `observedDay` and due day.
- **Negative (current truth):** Assert no fixed-seed probe was executed in this audit and no runtime success is claimed; assert that a low-accuracy report and a high-accuracy report produce the same executed sale for the same lot (no bridge), so any profit difference must come from the agent's own reasoning, not engine settlement.

## Stage findings

MA-01 (Critical), MA-02 (High), MA-03 (High), MA-08 (Medium). No runtime probe was run; all evidence here is **source-verified** plus the **committed-artifact** reference.
