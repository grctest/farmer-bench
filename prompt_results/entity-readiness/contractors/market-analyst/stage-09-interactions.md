# Stage 9: Interaction with fields, herds, machines and staff

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, `sell_spot`, owner-hour charge. |
| Exported schema | No field/herd/machine mutation arguments. |
| Registration / availability | Registered once; advice is read-only on world state except hours/fee. |
| Handler / dispatcher | `chargeAdviceHours` debits owner hours only (:577-600); reading truth uses `state.market`, `state.fields` without mutating them (:436-455). |
| Engine mutation | No inventory/field/herd mutation from a read. |
| Scheduler / Night caller | `finance-system.ts:146` delivers signal only. |
| Persisted state / invariants | `adviceReads`, `deliveredSignals`, owner-hour counters persist. |
| Observation / alert | `standingBand` from real reputation data (:654-656). |
| Ledger / NAV settlement | Fee only; no inventory effect. |
| Exact source symbols | `info-advice.ts:436-455,577-600`; `market-advice.ts#chargeAdviceHours:153`. |

## Stage-specific reality

Advice touches marketing state, cash/owner-hours and the agent's decision, not field, herd or machine state. Reading advice does not silently mutate inventory, and buyer-reputation guidance is read from persisted standing bands (`standingBand` in tool data) rather than fabricated.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| No hidden labour/machine gate | handler imports (:436-455) | source-verified | full |
| Reading does not mutate inventory | read-only truth paths | source-verified | full |
| Reputation guidance grounded in standing | `info-advice.ts:654-656` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Interaction is limited to advice, cash/hours and standing reads; no hidden world mutation exists.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High. Post-remediation context: Missing `sourceId` alias, rejection codes and the zero-cost cash gate resolved in `info-advice.ts` / `tool-codes.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
