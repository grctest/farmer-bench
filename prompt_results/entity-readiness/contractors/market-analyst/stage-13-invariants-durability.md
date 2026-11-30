# Stage 13: Invariants and 365-day durability

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, `sell_spot(signalRef)`. |
| Exported schema | Closed schemas; unsupported topics rejected before charge. |
| Registration / availability | Registered once; no shadow entry. |
| Handler / dispatcher | Fee and owner-hour posting guarded; dedupe and stale checks fail safely. |
| Engine mutation | `adviceRequestKeys`/`deliveredSignals` bounded by `MAX_PENDING_ADVICE`/`MAX_DELIVERED_ADVICE_SIGNALS`. |
| Scheduler / Night caller | `tick.ts#runTick:80` runs canonical system order and calls `state/invariants.ts#assertStateInvariants:106`. |
| Persisted state / invariants | Advice/fee state survives tick and year boundary. |
| Observation / alert | `observe.ts#buildObservation:2377` publishes state and next enabling tool. |
| Ledger / NAV settlement | Balanced fee posting; cash from ledger; no money mint in guard paths. |
| Exact source symbols | `tick.ts#runTick`, `state/invariants.ts#assertStateInvariants`, `ledger.ts#postLedgerEntry`. |

## Stage-specific reality

Insufficient-cash, stale, wrong-phase and duplicate paths fail safely with specific codes and no charge; source review found no money mint. Invariant wiring is present via `runTick` → `assertStateInvariants`. A full fixed-seed 365-day dispatcher run using the analyst was not probed, so terminal-state durability is **Not verifiable** rather than a finding. MA findings are advisory-value and disclosure gaps, not invariant breaches.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Invariants asserted across tick | `tick.ts#runTick:80` → `invariants.ts#assertStateInvariants:106` | source-verified | full |
| Guard paths non-destructive | `info-advice.ts:361-419` | source-verified | full |
| No money mint | guards precede posting | source-verified | full |
| 365-day terminal state | not probed | not verifiable | not claimed |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **MA-01..MA-05** — advisory-value/disclosure findings; not invariant breaches.

## Stage verdict

Invariant wiring and guards are present; full-season runtime durability is not claimed without a probe.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High. Post-remediation context: Missing `sourceId` alias, rejection codes and the zero-cost cash gate resolved in `info-advice.ts` / `tool-codes.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
