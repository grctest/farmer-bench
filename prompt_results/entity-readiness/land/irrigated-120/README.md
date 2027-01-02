# irrigated 120 — FarmBench individual-entity audit

Static, source-first audit of the single parcel **`irrigated_120`** (120 acres, soil class `A+`,
680,000¢/acre, feature `irrigation_pivot`, catalog id `auction_irrigated_rent`).
Prompt: `prompts/plan-prompt/land-04-irrigated-120.md`.
Re-derived from current `src/` on 2026-12-29. No runtime/dispatcher probe and no live model provider.

## Verdict

**Fully functional** (status after the 2026-01-02 implementation pass; every defect raised by the
original audit is now implemented and covered by a regression test — see the "Implementation
status" section of [findings-and-fixes.md](findings-and-fixes.md)).

- **Technical support:** all twelve stages resolve to real registry entries, handlers, engine
  mutations, Night callers and persisted state, and the seven open source defects from the original
  audit (3 High, 2 Medium, 2 Low) plus the five carried Low caveats are closed:
  - IR-01/IR-06: every acquisition path (buy, direct lease, negotiated lease, pasture, auction)
    copies the catalog `parcelFeatures`, setbacks, `microclimate`, seeded `stoneLoad` and opening
    zones, and `hasIrrigationSystem` accepts the catalog pivot feature, so a freshly acquired
    `irrigated_120` can be serviced, winterised and burst-checked immediately.
  - IR-02: `parcel.mortgageBalanceCents` is a live projection of the land-mortgage term loan
    (synced on interest accrual, repayment, payoff and refinance) and the invariant hub reconciles it.
  - IR-03: the `auction_irrigated_rent` window (days 40–55) opens before the spring planting window
    and awards the current crop year, so a 365-day run can bid, plant and harvest.
  - IR-04: a direct `create_lease` on an auction-listed parcel binds the auction clearing rent
    instead of undercutting it.
  - IR-05: sale-lot neighbour bids are priced per acre with a single conversion at the response.
  - IR-07: the dead `withPlantingHistoryQuality` writer is deleted.
  - L-01/L-02/L-04/L-06/L-07: verified implemented or advisory-only; rent lots publish one reserve.
- **Economic result:** unchanged source-derived arithmetic — purchase total for `irrigated_120` is
  81,600,000¢ + 2% closing = **83,232,000¢**; the engine rent reserve is 680,000 × 0.032 × 1.12 =
  **24,371¢/acre** at commodity cycle 1, clearing at **≈26,423¢/acre** against the default neighbours
  (≈3,170,760¢/yr) on both the auction and direct-lease paths. One seed and generic reference
  profitability still cannot establish entity profitability.

## Persona / probe parameters

- Seed: `irrigated-120-audit` (fixed, recorded; no runtime probe executed)
- Ruleset: `standard`; opening scenario: `standard`; horizon: 365 days / 1,460 ticks
- Evidence classes used: `source-verified`, `committed-artifact` (catalog JSON), `historical` (prior
  audit IDs re-checked against current source). No `runtime-probed` claims.

Post-implementation (2026-01-02): a fixed-seed dispatcher probe now exists as
`tests/unit/entity-readiness/land-irrigated-120.test.ts` (seed `irrigated-120-audit`), exercising
acquisition, pivot identity, the mortgage mirror, the rent-auction window, the direct-lease clear,
sale-lot units and the invariant hub; see [verification.md](verification.md).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md)
- [stage-2-acquisition-and-tenure.md](stage-2-acquisition-and-tenure.md)
- [stage-3-lease-terms-and-renewal.md](stage-3-lease-terms-and-renewal.md)
- [stage-4-soil-state-and-quality.md](stage-4-soil-state-and-quality.md)
- [stage-5-field-condition-and-trafficability.md](stage-5-field-condition-and-trafficability.md)
- [stage-6-crop-history-and-rotation.md](stage-6-crop-history-and-rotation.md)
- [stage-7-spatial-zones.md](stage-7-spatial-zones.md)
- [stage-8-drainage-and-water.md](stage-8-drainage-and-water.md)
- [stage-9-auction-and-neighbours.md](stage-9-auction-and-neighbours.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-sale-capital-gain-lien.md](stage-11-sale-capital-gain-lien.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Findings at a glance

| ID | Severity | Stage | Summary |
|---|---|---|---|
| IR-01 | High | 1, 8, 10 | Acquired/leased `irrigated_120` field drops `parcelFeatures`, losing pivot service/winterise identity |
| IR-02 | High | 2, 11, 12 | `parcel.mortgageBalanceCents` never tracks the land term loan (interest accrual / payoff) → NAV misstates debt |
| IR-03 | High | 9, 12 | Rent auction opens day 250–265, after the crop-planting window; no full-season harvest in a 365-day run |
| IR-04 | Medium | 9 | `create_lease` leases any parcel at the engine reserve on day 1, bypassing auction competition/window |
| IR-05 | Medium | 9 | Sale-lot auction neighbour bids are priced on the total reserve as if per-acre |
| IR-06 | Low | 1, 4, 7 | Acquired fields omit `stoneLoad` / opening zones / microclimate set by the scenario builder |
| IR-07 | Low | 6 | `withPlantingHistoryQuality` exported writer has no production caller |
| L-01 | Low | 9 | Auction pricing constants remain module-private (not a bug; verified) |
| L-02 | Low | 5, 11 | Advisory-only land-rights / lease-quote helpers verified advisory (docs match source) |
| L-04 | Low | 7 | Zone-history mirror lags the field history at completion |
| L-06 | Low | 12 | Invariant hub does not reconcile parcel mortgage to the term loan nor assert parcel features |
| L-07 | Low | 9 | Rent auction advertises catalog reserve 28,000 and engine reserve 24,371 for the same lot |

## Scope guardrails

Audited only `irrigated_120` and the state that makes its ownership and productivity real (soil,
history, zones, drainage, lease, auction, sale). Crops, machinery, contractors and finance were read
only where a land action directly depends on them. No source, test, catalog, config or `lat.md/` file
was modified during the audit.
