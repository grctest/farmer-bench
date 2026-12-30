# Findings and fixes

Re-derived on 2026-12-28 for
`prompts/extra-prompts/information/02-rumour-reliability-farmer.md`.
Evidence classes: `source-verified` (file/symbol + live-caller chain) and
`runtime-probed` (fixed-seed `seed: "1"` dispatcher probes P1–P7 in
[verification.md](verification.md)).

## F1 — HIGH — Rumour trust signal has no decision or settlement consumer

**Observed.** `seededBriefingRumours` has exactly two callers:
`get_observation` (`tools/registry/observe.ts:370`) and the UI-only
`townBoardRumours` (`engine/info-network.ts:837` →
`_elysia/app/src/sessions/observation.ts:6122`). No engine system, work order,
market, contract or settlement path reads `RumourItem.reliability`,
`confidence` or `claim`. Probe P1 returns 7 rumours; probe P2 shows
`stateChange: false` on every item; a repository search finds no `.claim`
consumer outside `info-network.ts`.

**Impact.** An AI agent can read and weigh the published `reliability` band,
but acting on a rumour changes nothing unless the agent separately calls a
real trade/work-order tool. The trust-signal mechanic is decision-support
only; it cannot drive a work order or a settled outcome, which is the core
question of this audit.

**Fix.**
- Add a bounded, persisted rumour consumer. For example, in
  `src/farmbench/engine/info-network.ts` add
  `resolveRumourForAction(rumour, action)` and thread a
  `rumourId`/`reliability` discount into `sell_spot`
  (`src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier`) and the
  contract rail, or into a work-order planner. Keep the size capped and
  persistence deterministic so replay hashes stay stable.
- Alternatively, if advisory-only is the intended contract, change the prompt
  framing in `lat.md/information-programs.md:13-15` to say explicitly that
  `reliability` is read-only decision support and no engine path consumes it.

## F2 — HIGH — `rumourTruthRate` is a deprecated alias with zero live callers; docs claim it sets truth frequency

**Observed.** `src/farmbench/engine/info-network.ts:157` declares
`export const rumourTruthRate: typeof clampRumourDraw = clampRumourDraw;`
with `@deprecated` on line 156. No source file calls it (only the public
barrels `public/engine.ts:844`, `public/engine-misc.ts:94` and
`api-manifest.json:927` re-export it). The actual price-rumour truth draw is
inline: `uniform(...) < rumourReliability('price')` at
`info-network.ts:308-311`. Probe P2 confirms
`rumourTruthRate === clampRumourDraw` and returns 0.5 for input 0.5.
`lat.md/information-programs.md:13` says "`rumourTruthRate` sets truth
frequency", which is false.

**Impact.** An agent or maintainer looking for the "truth rate" contract finds
a function that only clamps a 0..1 draw and never affects a rumour; the actual
truth source is hidden in a private helper. This is the exact
"published helper with no caller" failure mode the prompt targets.

**Fix.**
- Preferred: delete `rumourTruthRate` from `info-network.ts`, the public
  barrels and `api-manifest.json` (run `bun run api:manifest`), and update
  `lat.md/information-programs.md:13` to reference
  `rumourReliability(tag)` / `RUMOUR_RELIABILITY` as the truth-frequency source.
- If compatibility is required: implement
  `export function rumourTruthRate(tag: RumourTag): number { return rumourReliability(tag); }`
  and replace the inline call at `info-network.ts:309` with
  `rumourTruthRate('price')`.

## F3 — MEDIUM — `get_info_network` publishes `rumours: 0` (dead counter)

**Observed.** `informationNetworkSnapshot` returns `rumours: info.rumours`
(`tools/registry/info-economy.ts:148`). The `infoNetwork.rumours` field
(`engine/state/types.ts:234`) is initialized to 0 and never incremented
anywhere in `src/`. Probe P1: `get_info_network` returned `rumours: 0` while
`get_observation` returned 7 rumour rows. Probe P3: still `rumours: 0` after
attending an event.

**Impact.** The info read contradicts the observation and tells an agent there
are no rumours. `lat.md/tool-plumbing.md:71` claims the snapshot "publishes
rumours".

**Fix.** In `tools/registry/observe.ts:1625-1638` build the snapshot with the
run seed and market available, and return
`rumours: townBoardRumours(seed, state.clock.yearIndex, state.clock.day, state.market)`
(or the raw `seededBriefingRumours` fields), replacing the dead count. If the
schema must stay small, remove `rumours` from `informationNetworkSnapshot` and
fix the `lat.md/tool-plumbing.md` sentence.

## F4 — MEDIUM — Observation `info` slice is gated on existing info-network state

**Observed.** `buildObservation` sets `infoView = undefined` when
`state.extendedSystems?.infoNetwork === undefined`
(`engine/observe.ts:5632-5634`; spread at `:6017`). Probe P1 on a fresh run:
`get_observation().data.info === undefined`, so `knowledgeFlags`,
`eventOffers` and `adviceSources` are absent on day 1. Probe P3: after the
first attendance the slice appears. `get_info_network` exposes
`catalogue.events` but not the `eventOfferReadouts` projection
(`flagReduction`, `alreadyAttended`).

**Impact.** On day 1 an agent cannot see what each event costs or reduces
before spending an afternoon and 4,000–9,000 cents. This blocks rational
orientation.

**Fix.** In `engine/observe.ts` build a minimal info view when the network is
absent (e.g. `knowledgeFlags: knowledgeFlagReadouts([])`,
`eventOffers: eventOfferReadouts([])`, `adviceSources: ...`) or move the
`eventOfferReadouts` projection into `informationNetworkSnapshot`. A single
`eventOfferReadouts([])` is already enough to publish the reduction table.

## F5 — MEDIUM — Knowledge flag tightens every advice source, not the "relevant source", and no field risk rate reads it

**Observed.** `get_advice` computes
`fidelityMultiplier = ... * adjustedRiskRate(1, info.knowledgeFlags ?? [])`
(`tools/registry/info-advice.ts:592-600`) for every source/topic. The
`attend_event` description says "tightens the error band of advice from the
relevant source" (`tools/registry/info-events.ts:32-36`). Probe P4: one
`grain_rescue_training` flag changed both the `extension_bulletin` yield and
price reads (0.5 → 0.25 and 103.75 → 82.5). A repo-wide search for
`knowledgeFlag*` / `adjustedRiskRate` finds no field risk, work-order gate or
settlement consumer: the only live call is `info-advice.ts:599`.

**Impact.** The advertised mapping (event → relevant advice source) is not
enforced; flags are global advice-precision coupons. An agent expecting a
field-risk or work-order effect will be misled.

**Fix.** Either:
- map each flag to the relevant `AdviceSourceKind` (e.g. `grain_rescue_training`
  → `agronomist`/`extension`) and filter flags in `get_advice` before calling
  `adjustedRiskRate`; or
- update the `attend_event` description and `lat.md` to say the flag tightens
  all advice reads.
- If a real risk-rate effect is intended, call `adjustedRiskRate(baseRate, flags)`
  in the pest/disease/frost risk module and add an A/B test.

## F6 — LOW — `RumourItem.confidence` is a draw-scaled band, not a probability

**Observed.** `rumourItem` computes
`confidence = Math.round(reliability * draw * 100) / 100` where `draw` is the
seeded uniform `evidenceStrength` (`info-network.ts:246-249`). Probe P2: day-30
`price` has `reliability: 0.45` and `confidence: 0` because the draw was
~0.0025.

**Impact.** `confidence` can read as 0 for a moderately reliable rumour, and
its expected value is `reliability/2`, so an agent that weights by `confidence`
will under-use it.

**Fix.** Make `confidence` an alias of `calibratedReliability` (the published
band), and keep `evidenceStrength` as the explicitly-labelled reproducibility
draw; or rename it `sampleConfidence` and document the formula.

## F7 — LOW — Event attendance is flag-only; no KB/timestamp record

**Observed.** `info-events.ts:103-109` writes only the `flagId` into
`knowledgeFlags`; `AttendedEvent.recorded` (`info-network.ts:568`) claims a KB
record exists, but no memory or attendance record is written and
`knowledgeFlagReadout.expiresAt` is always `null` (`info-network.ts:741`).
Re-attendance is blocked permanently by `ALREADY_ATTENDED`
(`info-events.ts:80-86`).

**Impact.** The agent cannot recall *when* it attended, and repeated
attendance is impossible even years later. Mostly cosmetic, but the comment
overpromises.

**Fix.** Persist `{ eventId, yearIndex, day, phase, flagId }` in
`infoNetwork.attendance` (with an invariant in `invariants-extra.ts`), or
change the `recorded` comment and `KnowledgeFlagReadout.expiresAt` docs to
match flag-only persistence.

## F8 — LOW — Price-rumour subjects are not restricted to the farm's tradeable products

**Observed.** `seededPriceRumourClaim` selects `subjectId` from every market
subject with two finite closes (`info-network.ts:271-289`). Probe P2 (seed 1,
days 4–8) produced claims on `hog`, `alfalfa`, `wheat`, `hay` and
`cut_flowers` while the farm starts with corn. Day 1 has no claim at all
because there are fewer than two closes (`claimDay: 0`).

**Impact.** Most price rumours are unactionable for the current holding; day-1
scripts must handle a missing `claim`.

**Fix.** Pass the farm's crop/inventory ids into `seededPriceRumourClaim` and
restrict `subjects` to tradeable products (fallback to all subjects only if
the intersection is empty); document the day-1 no-claim behaviour in the
`get_observation` description.

## F9 — INFO — Coverage gaps: descriptions and saturation

- `get_observation` (`tools/registry/observe.ts:317`) does not mention rumours
  in its description; `get_info_network`'s does not mention knowledge flags or
  the event catalogue. Fix the descriptions so tool-selection by an LLM can
  find the surface.
- The knowledge-flag fidelity multiplier is clamped at 0.15
  (`info-network.ts:404`, `info-advice.ts:592-598`) and the band is rounded in
  0.25 buckets (`info-network.ts:455-461`), so stacking flags saturates and may
  produce no observable change. Publish the remaining headroom in
  `KnowledgeFlagReadout` or document the saturation.
- The advice sale cap (`ADVICE_SALE_PRICE_CAP_BPS` = 100 bps) plus the noise
  scale means the flag's value shift can clamp to the same price on both arms
  (probe P5: both `455` cents). If the flag is supposed to move a spot price,
  the cap or the noise scale needs calibration.

## Summary table

| # | Severity | Symbol / surface | Effect found | Fix owner |
|---|---|---|---|---|
| F1 | High | `seededBriefingRumours` | no decision consumer; decision-support only | engine/market-advice + docs |
| F2 | High | `rumourTruthRate` | deprecated uncalled alias; docs mismatch | info-network + public barrels |
| F3 | Medium | `informationNetworkSnapshot.rumours` | always 0; contradicts observation | tools/registry/info-economy |
| F4 | Medium | `buildObservation` `infoView` | absent on fresh run | engine/observe |
| F5 | Medium | `get_advice` fidelityMultiplier | global across sources; no risk rate | tools/registry/info-advice |
| F6 | Low | `RumourItem.confidence` | draw-scaled, reads as probability | info-network |
| F7 | Low | `AttendedEvent.recorded` | flag-only, no KB record | info-network / info-events |
| F8 | Low | `seededPriceRumourClaim` | non-tradeable subjects; day-1 no claim | info-network |
| F9 | Info | tool descriptions, fidelity floor | discoverability, saturation | registry + docs |
