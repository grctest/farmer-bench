# Stage 3 — Engine-authoritative gross

Intent: gross must be engine-derived and standing-scaled with caller rate/headcount ignored (`lat.md/enterprise-economics#Ancillary income`, `lat.md/community-welfare#Community standing`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` with state-derived and forged caller rate variants, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`); no forged-rate outcome claimed. Source-verified below.

**Source symbols inspected:** gross formula (`engine/diversified-enterprises.ts:488-492`), `offer_agritourism` tool invoke (`tools/registry/diversification.ts:102-128`), `adjustNeighbourStanding` (`diversified-enterprises.ts:525-530`), `AGRITOURISM_OFFERINGS` prices (`:30-71`).

- `pricePerHeadCents` comes only from `AGRITOURISM_OFFERINGS[offeringId]` (`:428`, `:491`); the tool takes `offeringId` and `heads` only (`diversification.ts:104-112`) — there is no caller rate argument to ignore.
- Standing factor is `clamp(0.9 + standing/1000, 0.8, 1.2)` from `state.neighbours?.[0]?.standing ?? 100` (`:488-489`), not a caller field. For a standing of 100 the factor is 1.0; 0 → 0.8 floor; 300 → 1.2 cap.
- Heads are caller-supplied but bounded to the offering's `maxHeadsPerDay` and the same-day aggregate caps (`:430-436`, `:468-484`), so a forged headcount cannot bypass capacity. `revenueCents` is returned in tool data (`:117-120`), making the quote observable.

**Verdict:** `works` — gross is engine-derived and standing-scaled; caller can only choose a bounded headcount.

**Findings:** F-03 (standing source is the first neighbour, not a general buyer-standing authority).
