# Stage 5: Booking, lead time and capacity

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `buy_machine`, `get_advice`. |
| Exported schema | `recommendationId`, `used`, catalog machine id; repeated identical orders deduped (:799). |
| Registration / availability | Registered once; no invented dealer-capacity tool. |
| Handler / dispatcher | `buy_machine` dedupes same-day identical orders; lead time from catalog tiers (7/14/21/28/35/42 days). |
| Engine mutation | Used machine condition 58 / 2,000 hours; new machine queued with delivery day. |
| Scheduler / Night caller | `tick.ts#runTick` advances integer delivery days. |
| Persisted state / invariants | Pending orders and machine inventory persist. |
| Observation / alert | `queuePosition`, duplicate-order code in result data. |
| Ledger / NAV settlement | One charge per order; duplicate requests do not double-charge. |
| Exact source symbols | `machinery.ts#buy_machine:799,1051-1100`; `info-advice.ts:69`. |

## Stage-specific reality

Lead times are catalog-derived integer days advanced on `runTick`; used machines are immediate at the published condition/hours. No dealer capacity limit is invented. Orders are idempotent by same-day repeat guard, so duplicate requests cannot double-order or double-charge.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Lead times integer by tier | `machinery.ts:1083`; catalog lead time | source-verified | full |
| Duplicate orders deduped | `machinery.ts:799` | source-verified | full |
| No capacity gate | absence in dealer tool paths | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Booking is idempotent and capacity-free with real tier lead times.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. M-1 (`equipmentDealerQuote` has no live caller) remains Medium. Post-remediation context: H-1 module — `quote.ts#equipmentDealerQuote` exists with an ignored-caller-price key list. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
