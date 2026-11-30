# Stage 13: Invariants and 365-day durability

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, `buy_machine`, repair/auction/financing tools. |
| Exported schema | Closed schemas; caller economics ignored. |
| Registration / availability | Registered once; no shadow entry. |
| Handler / dispatcher | Specific guards (insufficient cash, no new credit, duplicate order, wrong phase) fail safely without mutation. |
| Engine mutation | Machine assets and loan liabilities consistent with ledger. |
| Scheduler / Night caller | `tick.ts#runTick:80` runs canonical system order and calls `state/invariants.ts#assertStateInvariants:106`. |
| Persisted state / invariants | Machine/loan/ledger state survives tick and year boundary. |
| Observation / alert | `observe.ts#buildObservation:2377` and enable-tool notices publish state. |
| Ledger / NAV settlement | Balanced postings; no money mint found in dealer guard paths. |
| Exact source symbols | `tick.ts#runTick`, `state/invariants.ts#assertStateInvariants`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`. |

## Stage-specific reality

Guard paths (late order, insufficient cash, duplicate order, wrong phase) fail safely with specific codes and no mutation. Invariant wiring is present and source review found no money mint. A full fixed-seed 365-day dispatcher run using the dealer was not probed, so terminal-state durability is **Not verifiable** rather than a finding. M-1/M-2/M-3 are quality/authority gaps, not invariant breaches.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Invariants asserted across tick | `tick.ts#runTick:80` → `invariants.ts#assertStateInvariants:106` | source-verified | full |
| Guard paths non-destructive | `machinery.ts:372,388,799` | source-verified | full |
| No money mint in posting | guards precede posting; balanced entries | source-verified | full |
| 365-day terminal state | not probed | not verifiable | not claimed |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **M-1 / M-2 / M-3** — Medium authority/behavior gaps; not invariant breaches.

## Stage verdict

Invariant wiring and guards are present; full-season runtime durability is not claimed without a probe.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. M-1 (`equipmentDealerQuote` has no live caller) remains Medium. Post-remediation context: H-1 module — `quote.ts#equipmentDealerQuote` exists with an ignored-caller-price key list. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
