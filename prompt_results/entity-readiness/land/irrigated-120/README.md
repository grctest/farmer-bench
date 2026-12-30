# irrigated 120 — FarmBench individual-entity audit

Static, source-first audit of the single parcel **`irrigated_120`** (120 acres, soil class `A+`,
680,000¢/acre, feature `irrigation_pivot`, catalog id `auction_irrigated_rent`).
Prompt: `prompts/plan-prompt/land-04-irrigated-120.md`.
Re-derived from current `src/` on 2026-12-29. No runtime/dispatcher probe and no live model provider.

## Verdict

**Partially functional** (source-derived; not runtime-probed).

- **Technical support:** every stage in section 3 resolves to real registry entries, handlers,
  engine mutations, Night callers and persisted state. The core life-cycle — catalog parcel →
  acquisition (lease or purchase) → soil → crop/rotation → zones → drainage/water → auction →
  observation → sale/NAV — is wired in source. Seven source defects remain open
  (3 High, 2 Medium, 2 Low), plus five carried Low caveats; the most serious are a stale mortgage
  liability on financed land, the loss of the pivot feature on acquired fields, and the auction
  window falling outside the 365-day growing horizon.
- **Economic result:** **not re-probed.** Source-derived arithmetic only: purchase total for
  `irrigated_120` is 81,600,000¢ + 2% closing = **83,232,000¢**; the engine rent reserve is
  680,000 × 0.032 × 1.12 = **24,371¢/acre** at commodity cycle 1, with default neighbours clearing at
  **≈26,423¢/acre** (≈3,170,760¢/yr). The `auction_irrigated_rent` window (days 250–265) opens after
  the spring planting window, so a 365-day run cannot grow a full-season crop on the auction-acquired
  parcel. One seed and generic reference profitability cannot establish entity profitability.

## Persona / probe parameters

- Seed: `irrigated-120-audit` (fixed, recorded; no runtime probe executed)
- Ruleset: `standard`; opening scenario: `standard`; horizon: 365 days / 1,460 ticks
- Evidence classes used: `source-verified`, `committed-artifact` (catalog JSON), `historical` (prior
  audit IDs re-checked against current source). No `runtime-probed` claims.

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
