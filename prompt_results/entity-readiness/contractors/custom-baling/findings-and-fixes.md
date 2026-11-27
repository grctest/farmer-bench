# Findings and fixes — `baling` custom hire

Source-only; all findings **source-verified** against current `src/farmbench`. No runtime probe.

## BA-01 — Low: published quote surface is nine weeks, not eight
`machinery.ts:715,1979`. Align docs or code. Positive: both reads publish the documented count. Negative: beyond-horizon start days still refuse.

## BA-02 — High: immediate hire creates feed inventory, contradicting "recorded only"
**Where.** `tools/registry/machinery.ts:2729-2801` calls `applyForageWorkOrderCompletion` (`engine/forage.ts:948-1037` → `baleForage:651-695`) when an unbaled windrow exists, appending a forage lot (`machinery.ts:2799`). Booked hires are genuinely recorded-only (`machinery.ts:2414`; `coop-system.ts:743-749,1141-1199`).
**Impact.** The prompt's defining claim — "the hire records the `bale_straw` crew-days and cost but does NOT cure hay or create feed inventory" — is false for the immediate path. An agent paying 1400–3500¢/acre gets a real feed lot (with state-derived quality/moisture discounts, not perfect hay). The service description at `machinery.ts:2011` and the Night notice at `coop-system.ts:1190` say "recorded only" without qualifying the branch, which is materially misleading.
**Fix.** Either remove the immediate `applyForageWorkOrderCompletion` branch and require the farmer's `manage_forage` bale path (preserving recorded-only semantics for every hire), or explicitly document/gate the immediate branch and stop labelling it recorded-only in the tool response and Night notice.
- Positive: a booked hire posts cost only; feed is created only by the farmer's gated bale action.
- Negative: an immediate hire cannot silently mint a high-quality feed lot from a wet swath.

## BA-03 — Medium: below-quote rate rejected only on future bookings
`machinery.ts:2346-2362` vs `2504-2509`. Apply the same floor to immediate offers. Positive: at/above quote succeeds on both paths. Negative: below quote on either path returns `VALIDATION_ERROR`.

## BA-04 — Low: quote rounding and unused cancellation field
`commercial-helpers.ts:27`; `contractor-capacity.ts:277,393`. Unify rounding authority; drop/recompute the unused booking penalty field from locked cost. Positive: quote/floor and penalties agree. Negative: a high offer cannot change the forfeiture.

## BA-05 — Low: stale prior findings resolved in current source
Prior folder claimed fractional-acre crash, no Night +2, unadjusted market, owned-machine wear, unforfeited expiry, year-blind booking capacity and phantom feed. Current source: `machinery.ts:2156-2166,546-570,2955-2957,3041-3043,500-507`; `coop-system.ts:1171-1198,914-962,743-749`. Mark resolved; reissue only current defects.

No source, test, catalog, config or `lat.md/` file was modified.
