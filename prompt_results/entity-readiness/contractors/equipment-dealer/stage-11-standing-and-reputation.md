# Stage 11: Standing and reputation

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice(topic=buyer_reputation)` on the dealer is not the dealer's sales path; no counterparty-standing write found in dealer tools. |
| Exported schema | No standing/counterparty argument on `buy_machine`. |
| Registration / availability | `reputation.ts#COUNTERPARTY` and `negotiation.ts#counterpartyKind` exist as general concepts, not dealer-specific writes. |
| Handler / dispatcher | Dealer advice/purchase handlers do not write buyer or counterparty standing. |
| Engine mutation | No band change in dealer path. |
| Scheduler / Night caller | None. |
| Persisted state / invariants | Standing unchanged. |
| Observation / alert | `standing-neutral` posture disclosed in `get_advice` description (:270). |
| Ledger / NAV settlement | No standing-derived discount. |
| Exact source symbols | `reputation.ts#COUNTERPARTY`; `negotiation.ts#counterpartyKind`; `info-advice.ts:270`. |

## Stage-specific reality

Dealer interactions are **standing-neutral**: no live caller writes `COUNTERPARTY`/`counterpartyKind` standing from advice, quotes or purchases. This is flagged explicitly as the prompt requires. The seller conflict does not silently improve standing, and no claimed reputation effect lacks a caller because none is claimed.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Dealer relationship standing-neutral | no standing write in dealer tools; `info-advice.ts:270` | source-verified | full (disclosed) |
| Conflict cannot improve standing | dealer path writes no band | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None; standing-neutrality disclosed explicitly.

## Stage verdict

Dealer standing effects are absent and disclosed; no reputation mint exists.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. M-1 (`equipmentDealerQuote` has no live caller) remains Medium. Post-remediation context: H-1 module — `quote.ts#equipmentDealerQuote` exists with an ignored-caller-price key list. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
