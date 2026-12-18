# Stage 4 — Effective (standing, spatial/setback consequences, reputation recording)

**Gate:** the intended production, quality, risk, compliance or economic variable changes;
dependent reads and settlement consume persisted truth rather than caller labels; every sale
outlet enforces the same gates.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `REPUTATION_TRUSTED_MIN_SCORE = 85` | `reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` (90); `#reputationBand` (93–100) bands trusted≥85/good≥65/neutral≥35/watch≥15/else blacklisted | source-verified |
| `reputationPriceMultiplier` | `reputation.ts:103–106` → `0.95 + score/1000` (neutral 50 = 1.0) | source-verified |
| `reputationTermsMultiplier` | `reputation.ts:109–111` → `0.9 + score/500` (neutral 50 = 1.0) | source-verified |
| `adjustReputation` persists and clamps | `reputation.ts#adjustReputation` (196–249), `#clampScore` (529–535), bounds 0..100 | source-verified |
| `recordViolationReputation` −12/−4 | `reputation.ts:283` `const hit = severe ? 12 : 4`; severe derived in `compliance.ts:443` (`penaltyCents >= penaltyCapCents`) and `compliance-night.ts:107` (`caught > 1`) | source-verified |
| Regulator score changes every priced buyer | `src/farmbench/engine/buyer-standing.ts#regulatorComplianceFactor` (118–127), `REGULATOR_COMPLIANCE_WEIGHT = 0.25` (115); folded into `getBuyerStanding.priceMultiplier/termsMultiplier` (202–207) | source-verified |
| All sale outlets use one accessor | `getBuyerStanding` callers: `tools/registry/markets.ts:1428,1922`, `markets-tool-sell-spot.ts:325`, `market-channels.ts:961`, `logistics.ts:1559`, `community.ts:142,677`, `advanced-systems.ts:463`, `livestock/registry-livestock.ts:2815`, `engine/marketing-contracts.ts:1156`, `engine/market-system.ts:1462`, `custom-job-market.ts:153,303` | source-verified |
| `recordCommunityReputation` key | `reputation.ts#recordCommunityReputation` (444–458) writes `neighbour:<id>` (453) | source-verified |
| `recordWelfareReputation` key | `reputation.ts#recordWelfareReputation` (423–441) writes processor key via `recordProcessorStanding` | source-verified |
| `landlordReputationKey` lease→landlordId | `reputation.ts#landlordReputationKey` (161–177), used by `getCounterpartyReputation` (141–143) and `scoring.ts:655–659` | source-verified |
| Later interaction reads updated standing | `getBuyerStanding` reads `reputation` at call time (158–161) and recomputes factor (178); no cached score | source-verified |
| Spatial water-setback escalation | `lat.md/land-water.md:35` documents `fieldWaterSetbackCheck` third repeat "escalates through the neighbour-complaint path"; no `recordViolationReputation` caller in water code | source-verified (doc + grep) |
| Spray stop breach reaches regulator | `compliance.ts#recordSprayStopBreachViolations` (878–899) creates `spray_stop_breach` violation from notices → Night inspection lottery → `recordViolationReputation` | source-verified |
| No positive regulator write | grep of `COUNTERPARTY.regulator` in `src`: only `buyer-standing.ts:120`, `compliance.ts:702`, `reputation.ts:209/228/286/500/508` — all reads or negative writes | source-verified |

## Complete trace

- **Public tool/action + schema:** standing is read through `get_reputation`,
  `observation.regulatorStanding`, and indirectly through every sale quote (e.g. `sell_spot`,
  `settle_elevator`, `sell_direct`, `send_to_processing`). No public tool accepts a regulator
  score/band/multiplier.
- **Registration and availability predicate:** sale outlets are phase/domain gated by their own
  registry entries; `getBuyerStanding` is an engine function, not a tool, so it cannot be bypassed
  by an alternate public surface.
- **Handler:** `buyer-standing.ts#getBuyerStanding` resolves the buyer key
  (`standingKeyForBuyer`, 62–79), blends reputation and delivery standing (174–177), then
  multiplies both by the persisted regulator factor (178, 202–207).
- **Engine mutation:** regulator score is written only by `reputation.ts#adjustReputation` via
  `recordViolationReputation` (277–300) or the MMP-late call in `compliance.ts:700–705`.
- **Scheduler/Night caller:** violation hits occur in Night (`settlementSweepsNight` → sweeps;
  `inspectionLotteryNight`), so the economic effect appears after the Night pass, not at tool time.
- **Persisted state and invariants:** `state.reputation.counterparties['regulator'].score`;
  `assertReputation` (invariants-community.ts 200–232) enforces integer 0..100 and counters.
- **Observation/alert:** `regulatorStandingView` (reputation.ts 492–515) and `get_reputation`
  publish score/band; sale previews project the same factor through `observe-views.ts:1257,
  1751, 2019`.
- **Ledger/NAV settlement:** fines post `fines`/`cash`; score is not a NAV bucket
  (`scoring.ts` prices neighbour and landlord standing only, 629–659).
- **Exact source symbols:** `reputationPriceMultiplier`, `reputationTermsMultiplier`,
  `regulatorComplianceFactor`, `getBuyerStanding`, `recordViolationReputation`,
  `recordCommunityReputation`, `recordWelfareReputation`, `landlordReputationKey`,
  `fieldWaterSetbackCheck`, `recordSprayStopBreachViolations`.

## Assessment

**Pass with defect.** Standing is persisted and consequential: `DEFAULT_REPUTATION_SCORE = 50`,
`reputationBand` uses the published trusted threshold, price/terms multipliers are state-derived,
`adjustReputation` clamps, and `regulatorComplianceFactor` feeds every priced buyer outlet. The
documented neighbour/welfare/landlord reputation keys are written to their correct keys. Two
defects qualify this: REG-06 (no positive/recovery path, so the relationship is a one-way
ratchet) and REG-07 (water-setback/drift escalation does not reach the regulator violation seam;
only spray-stop-breach does). Economic magnitude of the price channel is bounded — see
07-repeatable-economical.md.

## Resolved since prior audit

- "Regulator standing is no longer write-only: `regulatorComplianceFactor` folds the compliance
  score into every priced buyer's multipliers" — **verified live** at
  `buyer-standing.ts:118/178/202–207` with ten+ downstream callers.
- "Violation marking is keyed and double-count is avoided" — verified for the primary path; see
  REG-03 for the residual dedup-backstop weakness.
