# Stage 13: Invariants and 365-day durability

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, subscription tool, work orders. |
| Exported schema | Closed topic/source enum; unsupported topics rejected before charge. |
| Registration / availability | Registered once; no shadow entry. |
| Handler / dispatcher | Fee/owner-hour posting guarded; dedupe, stale and expiry checks fail safely. |
| Engine mutation | `adviceRequestKeys`/`adviceReads` bounded; fresh frost read gates harvest non-destructively. |
| Scheduler / Night caller | `tick.ts#runTick:80` runs canonical system order and calls `state/invariants.ts#assertStateInvariants:106`. |
| Persisted state / invariants | Advice/fee/subscription state survives tick and year boundary. |
| Observation / alert | `observe.ts#buildObservation:2377` publishes state and next enabling tool. |
| Ledger / NAV settlement | Balanced fee posting; cash from ledger; no money mint in guard paths. |
| Exact source symbols | `tick.ts#runTick`, `state/invariants.ts#assertStateInvariants`, `ledger.ts#postLedgerEntry`. |

## Stage-specific reality

Stale, insufficient-cash, wrong-phase and duplicate paths fail safely with specific codes and no charge; source review found no money mint. The harvest frost gate returns `FROST_RISK` without destroying the order or minting cash. Invariant wiring is present via `runTick` → `assertStateInvariants`. A full fixed-seed 365-day dispatcher run using the service was not probed, so terminal-state durability is **Not verifiable** rather than a finding.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Invariants asserted across tick | `tick.ts#runTick:80` → `invariants.ts#assertStateInvariants:106` | source-verified | full |
| Guard paths non-destructive | `info-advice.ts:361-419`; `registry-work-orders.ts:454-466` | source-verified | full |
| No money mint | guards precede posting | source-verified | full |
| 365-day terminal state | not probed | not verifiable | not claimed |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **PW-01..PW-04** — advisory-value/disclosure findings; not invariant breaches.

## Stage verdict

Invariant wiring and guards are present; full-season runtime durability is not claimed without a probe.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Storm/heat topics remain ungated (PW-01 residual); weather reads still create no delivered signal (PW-02). Post-remediation context: PW-01 partly — `water-operations.ts#frostHarvestGateForField` is the exported frost/maturity gate. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
