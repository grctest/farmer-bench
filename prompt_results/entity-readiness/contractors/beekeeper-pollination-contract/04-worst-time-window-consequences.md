# 04 — Worst time to engage and window consequences

## Scope

Late/early acceptance, the four settlement-risk strings, late-accept non-backdating and phase-boundary closure of the opportunity.

## Evidence matrix

| Element | Source symbol | Evidence class |
|---|---|---|
| Late/in-bloom rejection | `registry-apiary-contracts.ts#manageApiaryContracts` → `POLLINATION_WINDOW_ELAPSED` naming `offerId`, `startDay` | source-verified |
| Stale offer recovery | same handler: `pollinationOfferKey` match → `STALE_OFFER` with `freshOfferId` | source-verified |
| No backdating | accepted contract stores `acceptedYearIndex`/`acceptedDay`; invariant requires `acceptedDay < startDay` for same year (`src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`) | source-verified |
| Risk labels published | `'crop in bloom'`, `'projected bloom from <stage>'`, `'calendar bloom fallback'`, `'nectar season fallback'`, `'projected window elapsed'` in `#pollinationOffers` | source-verified |
| Risk factor table | `src/farmbench/engine/bees.ts#POLLINATION_SETTLEMENT_RISK_FACTORS` (1 / 0.9 / 0.8 / 0.6) | source-verified |
| Risk factor live caller | `src/farmbench/engine/bees.ts#pollinationSettlementRiskFactor` — **zero callers in `src/`** (rg verified) | source-verified |
| Actual settlement pricing | `#createApiarySystem` uses `pollinationDeliveredRiskFactor({bloomOverlapDays, standFloweringDays})` only | source-verified |
| Phase boundary | `manage_bees` phase `M/A/E` (Night not available); window closes at `endDay`; settlement only on Night at `completedClock.day >= endDay` | source-verified |
| Mismatch note | settlement `riskMismatch = contract.settlementRisk !== undefined && !deliveryBasis.includes(contract.settlementRisk)` (string containment) | source-verified |

## Trace

A late accept is refused by the `startDay <= today` gate (never backdated). A contract accepted before bloom records its offered `settlementRisk`; at Night on/after `endDay`, `createApiarySystem` computes `bloomOverlapDays`/`standFloweringDays` from the persisted stand, then prices the fee with `pollinationDeliveredRiskFactor` (overlap ratio), not the label. Because `deliveryBasis` contains prose such as `"N colonies flowered X day(s)…"`, it never contains the literal risk label, so the "differs from recorded delivery basis" note fires on almost every labelled contract. The published risk strings therefore distinguish the *offer-time* basis in text, not the *settlement price*.

## Verdict

**Functional** for window gating and risk labelling; **partially functional** for the settlement-risk contract, because the label does not price the settlement.

## Findings

- **F-03 (Medium)** — risk labels are advisory; `pollinationSettlementRiskFactor` is dead; `riskMismatch` produces a spurious note.
