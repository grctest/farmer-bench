# Stage 3 - Engine-authoritative gross

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `hostAgritourism` revenue (`diversified-enterprises.ts:567-571`), `AGRITOURISM_OFFERINGS` prices, `src/farmbench/tools/registry/diversification.ts#offer_agritourism` args (`:158-169`).

## What works

Gross is `offering.pricePerHeadCents × heads × standingFactor`, with `standingFactor` clamped to 0.8..1.2 from neighbour standing (`0.9 + standing/1000`). The tool reads only `offeringId` and `heads`; there is no caller rate, and an unknown offering is `UNKNOWN_PROGRAM`. The gross is therefore engine-derived and standing-scaled, and `heads` is the only caller quantity (bounded by the gates).

## What is broken

The standing factor reads `state.neighbours?.[0]?.standing ?? 100` - the first neighbour in array order - rather than a community-standing authority or the average/relevant local standing. With no neighbours it defaults to 100 (factor 1.0).

## Fix

Use the published community standing score (or the mean over neighbours) and disclose the value used on the result.
