# Stage 6 — Reputation and standing

Verdict: **Fully functional**.

Persona: seed `1`, standard ruleset/opening, 365 days. Evidence: source-verified.

## What the design says

`lat.md/finance.md#Final finance parity pass`: "Standing reaches market terms" via `standingPriceFactor` and `futuresMaintenanceFloorCents`; `lat.md/finance-night.md#Settlement trust boundaries`: `credit.ts#lenderStandingTermFactor` applies standing to lending terms. The prompt asks whether `COUNTERPARTY`, the reputation multipliers and `recordDefaultReputation` change terms from persisted standing and remember a default.

## Complete trace

- Public tools/actions: `get_reputation` (`community.ts` registry) reads standing; `get_lender_status` (`finance.ts:1500`) publishes `standingBand`, `rating`, `rateBps` and `lenderIdentity`; `get_credit_status` publishes `denialOnRecord`/`commercialDenialScreen`. No caller-supplied score argument reaches these multipliers.
- Registration/availability: read tools are phase `'*'`; reputation helpers are engine-internal and imported by tools/engine paths, not registered as tools.
- Handler/engine mutation:
  - `reputation.ts#COUNTERPARTY:16` defines the closed counterparty set; `#LENDER_REPUTATION_KEY = 'lender':74` is the lender-specific key (created on first write, deliberately not pre-seeded).
  - `reputation.ts#reputationPriceMultiplier:103` = `round((0.95 + score/1000)*1000)/1000` (neutral 50 → 1.0, ±5%); `#reputationTermsMultiplier:109` = `round((0.9 + score/500)*1000)/1000` (neutral → 1.0); `#reputationServiceFeeMultiplier:119` = `round((2 - priceMultiplier)*1000)/1000`. All clamp the score to `0..100` via `clampScore:529` and reject non-finite scores to neutral.
  - `reputation.ts#recordDefaultReputation:262` applies a −25/−30 hit with reason `forward contract defaulted`, incrementing `defaults` via `adjustReputation:196`; `#adjustReputation` bounds the score, records year/day/reason, dedupes repeated regulator violation hits by absolute day (`:209–224`).
  - `credit.ts#recordLoanDefaultConsequences:667` combines `applyCreditRatingEvent(state, 'defaulted_loan')` (one rating band down, stamped in `programsState.applications`) with `recordDefaultReputation(..., LENDER_REPUTATION_KEY, lostCents)` — this is the collateral/lender default memory path, invoked from `lender.ts#checkLenderCovenants:1229`.
  - `credit.ts#lenderStandingTermFactor:902` derives the lending-term factor from `getReputationScore(state, LENDER_REPUTATION_KEY)` and `reputationTermsMultiplier`; `engine/finance.ts#standingFactor` uses it at `:458`.
  - `market-sale-paths.ts#settledLotPriceCents` applies `reputationPriceMultiplier` after the grade floor; `buyer-standing.ts#getBuyerStanding:203–206` publishes `priceMultiplier`/`termsMultiplier` from persisted scores; `options.ts#standingPriceFactor` and `market-system.ts#futuresMaintenanceFloorCents` widen option/futures terms from the same score.
- Scheduler/Night: covenant default (stage 4) writes the rating and reputation hit inside `covenantsNight`; no separate reputation Night pass is required.
- Persisted state/invariants: `state.reputation.counterparties` with `score`, `defaults`, `violations`, `lastUpdateYearIndex/Day`, `lastReason`; `invariants-community.ts` validates reputation shape; `invariants-standing-reload.ts#assertStandingReloadRoundTrip:12` pins keys through snapshot round-trip; `buyerStandingKey(COUNTERPARTY.elevatorStaff) === COUNTERPARTY.elevator` is asserted at `:78`.
- Observation/ledger/NAV: `reputationReport` (`reputation.ts:461`) publishes a sorted, bounded report; no reputation amount is booked into NAV (`reputation.ts:1–5` comment), terms change only at settlement outlets.
- Recovery: a remembered default is visible via `get_reputation` and `get_credit_status.denialOnRecord`; `appeal_contract_default`/`restoreDefaultReputation` (`marketing-contracts.ts`) is the appeal path for contract defaults.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Closed counterparty set and lender key | `reputation.ts#COUNTERPARTY:16`, `#LENDER_REPUTATION_KEY:74` | source-verified | pass |
| Multipliers are state-derived, bounded, caller cannot supply score | `reputation.ts:103,109,119,529` | source-verified | pass |
| Default remembered (rating + reputation hit) | `credit.ts#recordLoanDefaultConsequences:667`; `reputation.ts#recordDefaultReputation:262` | source-verified | pass |
| Standing changes lending/market terms | `credit.ts#lenderStandingTermFactor:902`; `engine/finance.ts:458`; `buyer-standing.ts:203` | source-verified | pass |
| Keys survive snapshot reload | `invariants-standing-reload.ts:12,78` | source-verified | pass |

## Findings in this stage

None.
