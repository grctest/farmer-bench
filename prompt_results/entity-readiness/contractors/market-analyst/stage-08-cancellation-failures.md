# Stage 8: Cancellation and failures

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice` with invalid/unsupported topic or insufficient cash. |
| Exported schema | Closed topic enum; unsupported topics rejected before charge. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `DUPLICATE_ADVICE_REQUEST`, `INVALID_TOPIC`, `UNKNOWN_ID`, `STALE_ADVICE`, `NO_OPERATOR`, `INSUFFICIENT_FUNDS` codes; all guards precede ledger posting (:361-419). |
| Engine mutation | Rejected paths return unchanged state. |
| Scheduler / Night caller | No pending signal staged on rejection. |
| Persisted state / invariants | No `adviceRequestKeys` entry added on rejection. |
| Observation / alert | Specific codes in `tool-codes.ts`. |
| Ledger / NAV settlement | Fee charged only after all guards pass; no refund/mint path. |
| Exact source symbols | `info-advice.ts:361-419`; `tool-codes.ts` codes. |

## Stage-specific reality

Failing a request is non-destructive: unsupported topics, insufficient cash, duplicate requests and no-operator conditions are rejected with specific codes before any charge. No path charges the fee while dropping the report; guards leave cash and NAV intact.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Specific rejection codes | `tool-codes.ts`; `info-advice.ts:361-419` | source-verified | full |
| No charge on failure | guards precede posting | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Failure modes are specific, non-destructive and fee-safe.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High. Post-remediation context: Missing `sourceId` alias, rejection codes and the zero-cost cash gate resolved in `info-advice.ts` / `tool-codes.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
