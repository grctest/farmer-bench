# Stage 4 — Rumour reliability

**Question:** does `RUMOUR_RELIABILITY` apply published bands, and does
`seededBriefingRumours` actually emit them on a live path?

**Verdict: WORKS AS A BRIEFING READ, INERT AS A DECISION INPUT.** The bands are
applied and the seeded price claim's hit rate matches the published band. No
engine path consumes the claim, and the AI prompt never receives the rumours.

## What the docs promise

`lat.md/information-programs.md`: `RUMOUR_RELIABILITY` bands run 0.35 (weather
claim) to 0.75 (land/equipment sale); `seededBriefingRumours` adds a seeded
up/down/unchanged price claim grounded in the last two recorded closes at or
before `claimDay`, its reliability draw controls whether the direction matches,
and rumour generation never mutates the farm. `lat.md/community-welfare.md`
covers the town board and counterparty view.

## What the code does

- `#RUMOUR_RELIABILITY` (info-network.ts:170–178): price 0.45, local_yield 0.6,
  elevator_queue 0.7, contractor_availability 0.65, land_equipment_sale 0.75,
  programme_deadline 0.5, weather_claim 0.35. `#rumourReliability` throws for an
  unknown tag.
- `#rumourItem` (info-network.ts:232–259): `confidence = round(band * draw * 100) / 100`,
  publishes `reliability` and `calibratedReliability` = band, `evidenceStrength` =
  draw, `stale = observedDay - claimDay > 2`, `stateChange: false`.
- `#seededBriefingRumours` (info-network.ts:346–393) draws one item per tag from
  the `advice` stream, then for `price` calls `#seededPriceRumourClaim`
  (info-network.ts:261–324), which compares the last two same-year closes at or
  before `claimDay` and picks the claimed direction using a draw against
  `rumourReliability('price')` (0.45).
- Live callers: `get_observation` appends `seededBriefingRumours(...)` to its
  result (`src/farmbench/tools/registry/observe.ts:351–357`), and the human
  dashboard builds its town board with `#townBoardRumours`
  (`src/_elysia/app/src/sessions/observation.ts:3790–3795`).

Seed-1 pure-function probe over a synthetic 365-day close history:

```
rumours: claims=361 hits=161 hitRate=0.446 upShare=0.371 publishedPriceReliability=0.45
```

So the band is honoured: the price claim is right about 45% of the time, as
published. (The probe is a synthetic zig-zag close path, not a calibrated market,
but it exercises the same seeded decision.)

### No consumer

`grep -rn "RumourPriceClaim|TownBoardRumour|BRIEFING_RUMOUR_TAGS|rumourItem("`
finds no engine or tool consumer of `RumourPriceClaim` beyond the definitions
themselves. `sell_spot`, `sign_marketing_contract`, `price_hta` and the work-order
gate never read a rumour; only paid `PriceSignal`s do. The rumour is a display
object with `stateChange: false`.

### Not in the AI prompt

The per-round prompt calls `cachedObservation(...)`
(`src/farmbench/providers/prompt.ts:523`), i.e.
`src/farmbench/engine/observe.ts#buildObservation`, which has no rumour field
(`grep` finds no `rumour` in observe.ts or observe-views.ts). Rumours appear only
if the agent explicitly calls `get_observation` (the tool handler appends them) -
after that they can live on as a past tool result in the conversation - or in the
human dashboard. The comment on `BRIEFING_RUMOUR_TAGS` calls them "seeded into
the Morning briefing", but the model briefing does not carry them.

### Presentation overstates the evidence

The engine is honest: `TownBoardRumour` carries
`reliabilityBasis: 'published-tag-band'` and `trackRecord: 'not-recorded'`
(info-network.ts:744–747). The web client says "Reliability is based on past
rumours for this kind of tip" (`src/_astro/src/components/game/info-desk.tsx:751`)
and the glossary says a reliability band "is a band with a sample behind it"
(`src/_astro/src/game/glossary.ts:936`). There is no sample and no track record.
No register or calibration band binds the seven constants either.

## What works

- Seven explicit bands, applied by tag.
- The seeded price claim is grounded in real recorded closes and its direction
  hit rate matches the published price band in the probe.
- Items are stateless observations; they cannot mutate the farm.

## What is broken or missing for an AI agent

- The price claim has no settlement, sale or standing effect.
- The AI agent only sees rumours if it spends a round on `get_observation`.
- `confidence` is band × a uniform draw, redundant with `evidenceStrength` and
  independent of whether the claim is right; an agent that thresholds on it is
  thresholding on a random number.
- Every rumour is attributed to the default `sourceTag: 'neighbour_coffee'`
  because `seededBriefingRumours` never passes a tag-specific speaker
  (info-network.ts:370–375), so the town board's speaker grouping collapses.
- The web and glossary copy claims a track record the engine says does not exist.

## Fixes

- Feed the price claim into a bounded decision (e.g. a rumour-adjusted basis or a
  discounted sale hint scaled by `calibratedReliability`), or remove the price
  claim and label the rest as flavour.
- Include the rumour list in the observation or in `get_advice`, not only
  `get_observation`.
- Rename `confidence` to `seededConfidenceDraw` or publish a real calibrated
  probability; keep `evidenceStrength` as the draw.
- Add a per-tag speaker table.
- Correct the two UI strings and register the bands.

Related findings: F6, F7, F14.
