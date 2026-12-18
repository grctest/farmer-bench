# Stage 1 — Orientation

**Question:** can the agent see available advice sources and their published
accuracy before any sale?

**Verdict: PARTIAL.** The source table is reachable on demand, but not passively.

## What the docs promise

`lat.md/information-programs.md` (Advice and rumours) says `PUBLISHED_ADVICE_SOURCES`
publishes eight sources with accuracy 0.55–0.9, bias 0.01–0.2, a cents cost, a lag
in days and a conflict flag, and that `get_advice` reports the terms the agent
pays for rather than hiding them. `lat.md/events-markets.md` (Markets and prices)
puts sale settlement on state-derived quotes.

## What the code does

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` spreads
  `infoAdviceToolEntries` and `infoValueToolEntries` (registry.ts:144–146), and
  `#providerVisibleTools` admits them. `get_advice` is one entry at order 54,
  phase `'*'`, `readOnly: false` (`src/farmbench/tools/registry/info-advice.ts:235–273`).
- With no `source`, `get_advice` returns the free guidance plus the whole source
  table with `id`, `kind`, `accuracy`, `bias`, `costCents`, `lagDays`,
  `ownerHours`, `conflictOfInterest` and `coveredBySubscription`
  (`info-advice.ts:362–378`, `389–434`). This is the orientation surface and it
  works before any sale.
- The per-round prompt front-loads information-domain tools
  (`src/farmbench/providers/prompt.ts:358`, `644`) so `get_advice` is discoverable
  even under the 200-name slice.
- Passive observation is thinner: the `information` block of
  `src/farmbench/engine/observe.ts#buildObservation` is guarded by
  `infoNetwork !== undefined` (`observe.ts:4114–4116`, spread at `4356`). A
  fresh opening has no `infoNetwork` seam (`readInfo` defaults to `{ rumours: 0 }`,
  `src/farmbench/tools/registry/info-common.ts:18–20`), so on day 1 the prompt does
  not show the source table, subscriptions or knowledge flags; the agent must call
  `get_advice`.
- Rumour reliability is not part of orientation at all: `RUMOUR_RELIABILITY` is
  only read inside `src/farmbench/engine/info-network.ts#rumourItem` and
  `#seededPriceRumourClaim` (info-network.ts:170–187, 245, 306). Nothing in
  `get_advice` or `get_info_network` lists the seven bands; they appear only on a
  delivered rumour item.

## What works

- All eight sources and their terms are one call away, with cost, lag, owner
  hours, conflict flag and subscription coverage.
- The advice tool is registered, provider-visible and available in every phase.
- The free guidance path is a genuine read with no charge.

## What is broken or missing for an AI agent

- Day-1 orientation is pull-only. An agent that reads its opening observation
  sees no information market; it must know to call `get_advice` first.
- The published-source skill numbers carry no calibration: only `market_analyst`
  has a source-register row (`src/farmbench/catalog/source-register.ts:1440–1455`)
  and a provisional tag (`src/farmbench/catalog/provisional.ts:883–891`); its two
  calibration bands are open `missing-observation` blockers
  (`src/farmbench/validity/calibration.ts:312–324`, `1025–1048`). The other seven
  sources are unregistered.

## Fixes

- Publish `adviceSources` (and the rumour band table) unconditionally in the
  observation, not only when `infoNetwork` exists: move the source projection out
  of the `infoView` IIFE in `observe.ts`.
- Add the seven rumour bands to `get_info_network`'s catalogue so orientation does
  not depend on seeing a rumour first.
- Register the remaining seven source rows and add observations for the two open
  analyst bands when operator data exists.

Related findings: F3, F7.
