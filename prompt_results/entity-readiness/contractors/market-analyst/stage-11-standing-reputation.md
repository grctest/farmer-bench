# Stage 11: Standing and reputation

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice(topic=buyer_reputation)`. |
| Exported schema | No standing write argument. |
| Registration / availability | Registered once; `COUNTERPARTY`/`counterpartyKind` are general concepts. |
| Handler / dispatcher | `adviceTopicTruth` reads a real standing band (`market-advice.ts:272-281`); no handler writes standing. |
| Engine mutation | None on standing. |
| Scheduler / Night caller | None. |
| Persisted state / invariants | Standing unchanged. |
| Observation / alert | `standingBand` returned; description states standing-neutrality (:270). |
| Ledger / NAV settlement | No standing-derived terms. |
| Exact source symbols | `market-advice.ts:272-281`; `info-advice.ts:270,654-656`; `reputation.ts#COUNTERPARTY`. |

## Stage-specific reality

Buying advice is **standing-neutral**: `adviceTopicTruth` reads a real band but no live caller writes `COUNTERPARTY`/`counterpartyKind` standing. The posture is stated in the tool description, but there is no explicit machine-readable `standingEffect:'none'` field, so an agent could still expect a dividend (MA-05, Low). No path mints a standing increase.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Buyer-reputation reads real band | `market-advice.ts:272-281` | source-verified | full |
| No standing effect field | tool data `:620-657`; description `:270` | source-verified | partial — MA-05 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | partial | full | full |

## Findings

- **MA-05 (Low)** — Standing-neutral relationship should be disclosed explicitly.

## Stage verdict

Standing is read but unchanged; an explicit no-effect field is the only gap.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High. Post-remediation context: Missing `sourceId` alias, rejection codes and the zero-cost cash gate resolved in `info-advice.ts` / `tool-codes.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
