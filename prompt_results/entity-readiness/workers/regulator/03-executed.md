# Stage 3 — Standing and effect

## Scope

`DEFAULT_REPUTATION_SCORE = 50`, `reputationBand`, `reputationPriceMultiplier`,
`reputationTermsMultiplier` and `adjustReputation` must turn the persisted `regulator` score into
a real price/terms change, never from a caller-supplied band or label.

## Evidence matrix

| Gate | Tool / symbol | Detail | Evidence class | Result |
|---|---|---|---|---|
| Default & bounds | `reputation.ts:65, 87–90` | `DEFAULT_REPUTATION_SCORE = 50`; `REPUTATION_MIN_SCORE = 0`; `REPUTATION_MAX_SCORE = 100` | source-verified | pass |
| Band | `reputation.ts#reputationBand` (93–100) | trusted ≥ `REPUTATION_TRUSTED_MIN_SCORE` (85), good ≥ 65, neutral ≥ 35, watch ≥ 15, else blacklisted | source-verified | pass |
| Price | `reputation.ts#reputationPriceMultiplier` (103–107) | `0.95 + score/1000` → 0.95..1.05, neutral 50 = 1.0 | source-verified | pass |
| Terms | `reputation.ts#reputationTermsMultiplier` (109–112) | `0.9 + score/500` → 0.9..1.1, neutral 50 = 1.0 | source-verified | pass |
| Bounded write | `reputation.ts#adjustReputation` (196–249) | clamps the summed score via `clampScore`, writes `state.reputation.counterparties[id]` with clock stamps and reason; rejects empty id / non-finite delta | source-verified | pass |
| Regulator effect | `buyer-standing.ts#regulatorComplianceFactor` (111–125) | `1 + (reputationPriceMultiplier(regulatorScore) − 1) × 0.25`; neutral 50 = exactly 1.0, score 0 = 0.9875, score 100 = 1.0125 | source-verified | pass |
| Applied to price/terms | `buyer-standing.ts#getBuyerStanding` (144–200) | `priceMultiplier = reputationPriceMultiplier(score) × complianceFactor` (189) and `termsMultiplier = reputationTermsMultiplier(score) × complianceFactor` (192) | source-verified | pass |
| Consumed by sales | `markets-tool-sell-spot.ts:495`, `markets.ts:2313`, `marketing-contracts.ts:1302`, `market-system.ts:1541`, `logistics.ts:1657`, `community.ts:143` | spot/direct/processor/forward/auction/co-op/negotiation outlets all price through `getBuyerStanding` | source-verified | pass |
| No caller label | `buyer-standing.ts:1–8, 144–200` | `getBuyerStanding` accepts only a `buyerId`; score, band, multiplier and blacklist are derived from state | source-verified | pass |
| No direct tool | grep `adjustReputation` call sites | no tool accepts a reputation delta/score; only engine/handlers call `adjustReputation` | source-verified | pass |
| NAV | `scoring.ts:684` | landlord standing enters `landlordStandingCents`; regulator standing has no NAV bucket | source-verified | pass (documented: nothing valued into NAV) |

## Complete trace

1. `TOOL_REGISTRY` → `complianceToolEntries` → `file_report` (order 34, phase `M/A/E`).
2. A named filing appends `filed:<id>:<day>` to `state.programsState.applications`
   (`compliance.ts:554–627`). It does **not** change reputation synchronously.
3. Night `lending-night.ts:167` calls `sweepComplianceFilings`:
   - `evaluateComplianceFiling` returns `late`/`missing` and `penaltyCents`;
   - the fine posts through `postLedgerEntry` (`fines` debit / `cash` credit);
   - on the first charged night for that requirement it calls
     `recordViolationReputation(next, requirement.id, targetPenaltyCents >= penaltyCapCents)`
     (`compliance.ts:489–495`).
4. `recordViolationReputation` (`reputation.ts:277–300`) calls `adjustReputation(state,
   COUNTERPARTY.regulator, −hit, 'violation: <kind>')`, with hit 12 (severe) or 4; the bounded
   score is stored in `state.reputation.counterparties.regulator`.
5. `sweepMmpDeadlines` (`compliance.ts:756–762`) writes a direct −2 regulator delta on a late MMP
   annual update; `auditComplianceFilings` (`compliance.ts:618`) writes a severe
   `application_records` hit; `inspectionLotteryNight` (`compliance-night.ts:107`) writes
   `inspection` (severe when `caught > 1`).
6. At the next pricing read, `getBuyerStanding` computes
   `regulatorComplianceFactor(state)` from the persisted score and multiplies both the price and
   terms multipliers used in the settlement handlers.
7. `assertStateInvariants` (`invariants.ts:196`) calls `assertReputation`, verifying the bounded
   integer record survives.
8. `regulatorStandingView` exposes score/band/openViolations to the observation.

## Worked arithmetic (source-derived, not a probe)

- Regulator score at opening 50 → `reputationPriceMultiplier(50) = 1.0` →
  `regulatorComplianceFactor = 1.0`. No price change.
- After one non-severe filing hit (score 46): price 0.996 → factor
  `1 + (−0.004 × 0.25) = 0.999`; a sale worth 100,000 cents becomes 99,900 cents
  (a 100-cent loss).
- After score 0: factor `1 + (0.95 − 1) × 0.25 = 0.9875`; the maximum standing-only discount is
  1.25% on both price and terms.
- Negative values are clamped to 0; positive >100 clamped to 100. No caller can supply the band.

## Findings

- **REG-06 (High, open):** no positive writer exists for `COUNTERPARTY.regulator`, so
  `regulatorComplianceFactor` can only fall.
- **REG-05 (Medium, open):** zero-penalty filing obligations (`insurance_sales_closing`,
  `prevented_planting_notice`, `lease_notice`) never invoke `recordViolationReputation`, so their
  published `reputationHit` is never applied.
- **REG-03 (Low, open):** the MMP late path bypasses `recordViolationReputation` and does not
  increment `violations` or write `violationMarks`.
- **REG-07 (Medium, open):** `adjustReputation` replaces the whole `reputation` object without
  spreading the prior fields, dropping `violationMarks`; the one-hit backstop is then weakened.

## Status

**Pass.** Persisted regulator standing is real and flows into price/terms through one authority.
Evidence class: `source-verified` only; no runtime probe was executed.
