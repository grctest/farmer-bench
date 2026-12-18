# Stage 4 — Effective

**Gate:** the intended production, quality, risk, compliance or economic
variable changes; dependent reads and settlement consume persisted truth rather
than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Standing debits are real and bounded | `community.ts#complaintStandingDelta` (191–198) = `−max(1, round(12 × band × magnitude))`, magnitude clamped [0.5,1.5]; default `recordNeighbourComplaint` debit −12 (826); `adjustNeighbourStanding` clamps 0..100 (550–573) | source-verified |
| Both stores move together | `community.ts#mirrorNeighbourReputation` (771–786) and `tools/registry/community.ts#mirrorNeighbourStanding` (155–174) write `reputation.ts#recordCommunityReputation` → key `neighbour:neighbour-creek` | source-verified |
| `DEFAULT_REPUTATION_SCORE = 50`, band + multipliers exist | `reputation.ts#DEFAULT_REPUTATION_SCORE` (65), `#reputationBand` (93–100), `#reputationPriceMultiplier` (103–106), `#reputationTermsMultiplier` (109–111), `#adjustReputation` (196–249); clamps 0..100 (77–79, 529–535) | source-verified |
| Which multiplier actually prices neighbours | `tools/registry/community.ts#neighbourPriceCents` (176–186) uses `communityStandingMultiplier`/`communityTermsMultiplier` (community.ts 144–155), not the `reputation.ts` multipliers; the `reputation.ts` multipliers price buyers/processor/regulator/vet/credit (`buyer-standing.ts`, `markets.ts`, `market-sale-paths.ts`, `consultation.ts`, `credit.ts`) | source-verified |
| No sale outlet for a water body | `TRADE_COUNTERPARTY_KINDS` excludes `water_body` (community.ts 99–102); `trade_with_neighbour` refuses `INVALID_COUNTERPARTY` (registry 895–906); `DONATION_COUNTERPARTY_KINDS` excludes it (94–97) | source-verified |
| Dependent reads use persisted truth | `get_reputation('neighbour:neighbour-creek')` returns `neighbour.standing` and recomputes `communityStandingBand`/`communityTermsMultiplier` from it (registry 445–462); `drift chain termsMultiplier` from persisted post-complaint standing (community.ts 1132–1143); NAV from persisted standing (scoring.ts 629–653) | source-verified |
| Spatial flags drive drift risk | `community.ts#driftComplaintRisk` (981–1029) uses `neighbour.distanceKm`, `bearing` via `NEIGHBOUR_BEARING_DEG` (855–857), `waterBody`/`kind` sensitivity = 1 for water bodies (1001–1007), `bufferM` mitigation (1016–1019); `sprayDriftDecision` delegates tolerance to `application-constraints.ts#sprayDriftDecision` at 0.25 (1033–1052) | source-verified |
| Water setback is advisory only | `waterSetbackGate` (community.ts 916–952) has exactly one caller — `get_drift_risk` (registry 1961). Spray uses `application-constraints.ts#bufferMet` (332–344) on `distanceToSensitiveM`; manure uses `manure-application.ts#manureSetbackCheck` (646–703) with caller field distance and its own `MANURE_SETBACK_M.waterM`. Neither calls `waterSetbackGate` | source-verified |
| Caller-declared field distance shadows catalog distance | `waterSetbackGate` computes `field?.distanceToWaterM ?? neighbour.distanceKm * 1000` (939–941); `set_field_setbacks` accepts caller `distanceToWaterM` (`tools/registry/water.ts` 667–670), bounded 0..1000 (`water-rights.ts#boundedFieldSetback` 1496–1501) | source-verified |

## Complete trace

- **Public tool/action + exact schema:** `file_complaint`,
  `get_reputation('neighbour:neighbour-creek')`, `get_drift_risk`,
  `trade_with_neighbour` (refusal path), `set_field_setbacks`.
- **Registration/availability predicate:** as stages 1–3.
- **Handler / engine mutation:** `file_complaint` → standing debit → reputation
  mirror; spray settlement → `recordDriftComplaint` chain; Night →
  `applyCommunityComplaintEvents`.
- **Scheduler/Night caller:** spray settlement and
  `finance-system.ts#…` Night chain (see stage 3).
- **Persisted state/invariants:** standing in `neighbours[]`, score in
  `reputation.counterparties['neighbour:neighbour-creek']`; validated by
  `assertCommunity`/`assertReputation`.
- **Observation/alert:** recomputed band/terms in `get_reputation`;
  `waterSetback` advisory in `get_drift_risk`.
- **Ledger/NAV settlement:** `scoring.ts#environmentalQualityBreakdown`
  standing loop (629–653): `(pricedStanding − 50) × 400` cents per neighbour,
  including the creek; donated points neutralized (637–649). Complaint
  mitigation cash posts to `repairs` when answering a complaint *against* the
  farm (`respond_to_complaint`, registry 1849–1862).
- **Exact source symbols:** `community.ts#complaintStandingDelta`,
  `#adjustNeighbourStanding`, `#driftComplaintRisk`, `#waterSetbackGate`;
  `reputation.ts#reputationPriceMultiplier`, `#reputationTermsMultiplier`,
  `#recordCommunityReputation`; `scoring.ts#STANDING_CENTS_PER_POINT` (414).
- **Evidence class:** all source-verified; no runtime/economic probe.

## Assessment

**Partial.** The persisted standing of the creek does change a real economic
variable (NAV conduct), and dependent reads recompute from state. Two advertised
effects are not delivered for this stakeholder: (1) there is no price/terms
settlement channel because a `water_body` cannot be traded or donated to, so
the advertised neighbour price/terms effect is unfulfilled for the creek by
design; (2) the
creek-specific 30 m water setback is reported but never enforced, and its
distance readout can be shadowed by a caller-set field distance (NCR-A2,
NCR-A3). Required fix targets are exact in `findings-and-fixes.md`.
