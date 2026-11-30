# Stage 3: Best time to engage — Beekeeper pollination contract

**Stage verdict: Fully functional.** The agent can see the bloom forecast and offer window.

## Trace (current source)

| Item | Detail |
|---|---|
| Public tool/action + exact schema | `manage_bees action=offers`. |
| Registration and availability predicate | Offer IDs `POLL-<year>-<field>-<start>-<end>`; window before bloom. |
| Handler and validation/normalization | Offers generated from crop GDD/pollinationSensitivity or nectar days 60-240. |
| Engine mutation | Accept before startDay; `POLLINATION_WINDOW_ELAPSED` otherwise (`:369-383`). |
| Scheduler / Night caller | Bloom forecast visible in offers. |
| Persisted state + invariants | Offer/contract state persisted. |
| Observation / alert / deadline | Offers publish startDay/endDay and settlementRisk. |
| Ledger / NAV settlement | No charge for reading offers. |
| Exact source symbols | registry-apiary-contracts.ts:67-244,321-383 |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | PASS | See trace above |
| Reachable | PASS | See trace above |
| Executed | PASS | See trace above |
| Effective | PASS | See trace above |
| Observable and recoverable | PASS | See trace above |
| Settled and durable | PASS | See trace above |
| Repeatable and economical | PASS | See trace above |

## Findings raised at this stage

L-1 (generator location).

## Scope note

Pollination contract and apiary/field colony placement only; honey production, other contractors and general crop marketing are out of scope.

## Re-run evidence note

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No fee posts at acceptance, risk strings do not price the fee, and the offer generator lives in the tool layer. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
