# 01 — Orientation

Question: do `buildObservation` and the info reads surface available subscriptions and their enabling `subscribe` tool before the agent acts?

## Contract

`lat.md/information-programs.md#Sensors and subscriptions` documents the closed
`SUBSCRIPTION_CATALOG` (market, weather, agronomy and advisory feeds at
18,000–60,000 cents, multipliers 0.55–0.65, 365-day prepay) and says the
`info` slice in `[[src/farmbench/engine/observe.ts#buildObservation]]` labels
the combined noise multiplier and retained reads as an advisory projection with
`settlementInput: false`. The same section names
`[[src/farmbench/engine/info-subscriptions.ts#advisedLagDays]]` and
`[[src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents]]` as the
timeliness/fee authority.

## What the source does

- `src/farmbench/engine/observe.ts#buildObservation` (line 5509) builds
  `infoView` only when `state.extendedSystems?.infoNetwork` exists
  (`observe.ts:5632–5633`), and attaches it only when defined
  (`observe.ts:6017`).
- When the slice exists it is complete: `subscriptionIds`, `noiseMultiplier`,
  `coveredSourceIds`, and `availableSubscriptions[]` with `costCents`,
  `noiseMultiplier`, `expectedNoiseMultiplier`, `expectedNoiseReductionPct`,
  `coveredSourceIds`, `lagReductionDays` and `enablingTool: 'subscribe'`
  (`observe.ts:5641–5730`).
- The separate info reads:
  - `get_subscriptions` (`src/farmbench/tools/registry/info-economy.ts:667`)
    returns active records, the whole `SUBSCRIPTION_CATALOG`, the combined
    multiplier and per-source `sourceNoiseMultipliers`, but no `enablingTool`.
  - `get_value_of_information`
    (`src/farmbench/tools/registry/info-value.ts`, order 85.5) publishes
    `pricing.subscriptions[]` with `enablingTool: 'subscribe'`.
  - `get_info_network` publishes `catalogue.subscriptions`
    (`src/farmbench/tools/registry/info-economy.ts:1630`) without
    `enablingTool`.
  - `get_advice` with no `source` lists `sources[]` with `costCents` and
    `coveredBySubscription` (`src/farmbench/tools/registry/info-advice.ts:390–420`);
    its coverage flag is derived from `advisedVisitCostCents(...) === 0`, not
    from an active subscription (see F-03).

## Runtime probe (seed 1)

`probes/probe-subscription-metadata.seed1.out`:

- A fresh `get_observation` on day 1 morning returns **no** `info` slice
  (`infoPresent: false`), its `catalogues` do **not** contain a subscriptions
  entry (they do contain `sensors`), and no `opportunities` row mentions
  `subscribe`.
- `get_info_network` returns the four subscription ids but
  `hasEnablingToolOnCatalogue: false`.
- `get_subscriptions` returns the four ids, `noiseMultiplier: 1`, and
  per-source multipliers of `1`, with `enablingTool` absent.
- `get_value_of_information` returns `pricing.subscriptions[]` with
  `enablingTool: 'subscribe'` (probe `probe-subscription-loop.seed1.out` →
  `orientation.valueOfInformation.subscriptionPricing`).
- After a `subscribe` call, `get_observation` does carry the `info` slice:
  `subscriptionIds: ['market_news']`, `noiseMultiplier: 0.65`,
  `availableSubscriptions[]` each with `enablingTool: 'subscribe'`.

## Verdict

**Partially exposed.**

What works: once `infoNetwork` exists, `buildObservation` advertises every
catalog offer with its expected noise multiplier, lag reduction and the
enabling `subscribe` tool; `get_value_of_information` always advertises the
enabling tool.

What is broken or missing: on a fresh run the primary orientation surface
(`get_observation`) does not expose the subscription catalogue or `subscribe`,
and `get_info_network`/`get_subscriptions` omit the enabling tool. An agent
that looks only at the first observation must discover the information tools
some other way. Fixes are in
[findings-and-fixes.md](findings-and-fixes.md) F-02 and F-06.

## Evidence class

- `doc-verified` — `lat.md/information-programs.md#Sensors and subscriptions`.
- `source-verified` — `observe.ts#buildObservation`, `info-economy.ts#subscribe`,
  `info-economy.ts#get_subscriptions`, `info-value.ts#get_value_of_information`.
- `runtime-probed` — `probes/probe-subscription-metadata.seed1.ts` and
  `probes/probe-subscription-loop.seed1.ts` (seed 1).

