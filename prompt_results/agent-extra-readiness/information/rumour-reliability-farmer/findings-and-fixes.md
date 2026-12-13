# Findings and fixes

Ranked Critical / High / Medium / Low. Each finding is source-verified with a
live-caller chain; no runtime probe was run in this pass (batch rules), so
runtime behavior is **not re-probed**.

No Critical or High findings.

## RR-01 - Medium - Knowledge flags only tighten advice precision; no risk gate, work order or settlement consumes them

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/info-network.ts#knowledgeFlagReduction`
  (652-658) -> `adjustedRiskRate` (661-672) -> the only internal caller
  `src/farmbench/tools/registry/info-advice.ts:566`
  (`adjustedRiskRate(1, info.knowledgeFlags ?? [])` inside
  `fidelityMultiplier`). `knowledgeFlags` is otherwise only published
  (info-advice.ts:701, `src/farmbench/tools/registry/info-economy.ts:149`).
- **Why:** `attend_event` advertises a flag that "reduces the relevant risk
  rate" (`src/farmbench/tools/registry/info-events.ts:32`), but the only rate
  affected is the advice noise/error band. No work-order gate, pest/disease
  risk, harvest-rescue rate, payroll or insurance decision reads a flag, so an
  event cannot change a settled outcome. This is the suspected advisory-only
  seam confirmed.
- **Exact fix:** consume the flags where their names claim: e.g.
  `pesticide_licence` in spray/compliance gates, `grain_rescue_training` in
  storage/rescue decisions, `cdl_renewal` in hauling, `resistance_management_workshop`
  in resistance scoring, `financial_management_course` in credit terms - or
  reword the tool description to "tightens advice precision" and stop
  implying a risk-rate effect.
- **Positive regression scenario:** holding a flag changes a work-order
  eligibility or risk outcome (and still tightens the advice band).
- **Negative regression scenario:** attending an event twice still returns
  `ALREADY_ATTENDED`; unpaid/unattended flags still have no effect.

## RR-02 - Medium - The price-rumour truth draw is recomputable from the published run seed, bypassing the reliability band

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/info-network.ts#seededPriceRumourClaim`
  (307-319): `uniform(seed, 'advice', observedDay, 'rumour:${yearIndex}:price:truth', 0) <
  rumourReliability('price')`. Live chain: `get_observation`
  (`src/farmbench/tools/registry/observe.ts:347`) ->
  `seededBriefingRumours` (349-396) -> `seededPriceRumourClaim`. Seed:
  `src/farmbench/engine/facade.ts:217` ->
  `src/farmbench/engine/run-config.ts:401-405` -> `get_run_config`
  (`src/farmbench/tools/registry/foundation.ts:1210-1211`).
- **Why:** `uniform` is a stateless hash (`src/farmbench/core/rng.ts:96-120`).
  With the published seed, year, day and key, an agent computes `isAccurate`
  exactly: true means the claim equals the actual close direction, false means
  it is one of the alternatives. The 0.45 reliability band is then irrelevant.
- **Exact fix:** draw rumour truth from a run-private salted stream, or stop
  publishing the run seed (see also the advice audit's AD-01).
- **Positive regression scenario:** with the same public run config, the truth
  draw cannot be reproduced, while the briefing stays deterministic per
  persisted state.
- **Negative regression scenario:** reliability/confidence fields and the
  claim's grounding in closes stay unchanged.

## RR-03 - Low - `rumourTruthRate` is a deprecated no-caller alias, but the docs say it sets truth frequency

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/info-network.ts#rumourTruthRate` (159-160),
  alias of `clampRumourDraw` (152-157); only public re-exports
  (`src/farmbench/public/engine.ts:779`,
  `src/farmbench/public/engine-misc.ts:91`). The doc sentence is in
  `lat.md/information-programs.md#Advice and rumours` ("rumourTruthRate sets
  truth frequency").
- **Why:** the alias clamps a draw; it does not set a truth rate, and the real
  price-claim truth uses `rumourReliability('price')` (info-network.ts:307-319).
  An agent or author following the doc looks in the wrong place.
- **Exact fix:** update the doc to name `rumourReliability`/`seededPriceRumourClaim`;
  mark the alias deprecated in the docs or remove the export in a major version.
- **Positive regression scenario:** docs and code agree; `clampRumourDraw`
  behavior unchanged.
- **Negative regression scenario:** the existing alias test
  (`tests/unit/engine/enh-slice-23b.test.ts:193-195`) keeps passing.

## RR-04 - Low - `info.rumours` is never incremented, so `get_info_network` always reports 0

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/state/types.ts:238` declares
  `rumours: number`; every write spreads or initialises 0
  (`src/farmbench/engine/market-advice.ts:194,458`,
  `src/farmbench/tools/registry/info-advice.ts:281,700`,
  `src/farmbench/tools/registry/info-economy.ts:148`). No increment exists in
  `src/`.
- **Why:** the field is an advisory-only record: `get_info_network` reports a
  rumour count that can never change, while the real rumour list is generated
  on the fly by `get_observation`.
- **Exact fix:** remove the field from the snapshot (and state, with a
  migration), or increment it when briefing rumours are emitted and document
  what it counts.
- **Positive regression scenario:** the info snapshot reports a count that
  matches the delivered briefing items, or no count field at all.
- **Negative regression scenario:** persisted-state compatibility for existing
  saves.

## RR-05 - Low - `attend_event` accepts `event`/`event_id` in the handler but the fallback schema advertises only `eventId`

- **Evidence class:** source-verified.
- **Where:** handler aliases at
  `src/farmbench/tools/registry/info-events.ts:35`; schema keys from
  `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
  (1411-1429) over the generated table, which lists `eventId` but not `event`
  or `event_id`.
- **Why:** an agent calling with snake_case is rejected by schema validation
  before the handler can accept it - a discoverability/consistency defect, not
  a truth leak.
- **Exact fix:** add `event`/`event_id` to the `attend_event` handler key list
  (or drop the aliases from the handler).
- **Positive regression scenario:** `attend_event { event_id: 'grain_rescue_training' }`
  succeeds.
- **Negative regression scenario:** unknown event ids still return `UNKNOWN_ID`.

## Notes (not findings)

- Rumours never mutate state (`stateChange: false`), by design.
- `buildObservation` does not include the rumour list; the `get_observation`
  wrapper does. Layering note only.
- Staleness is a simple `> 2 days` comparison against the claim day
  (info-network.ts:259, 392); no configurable window exists, but it is
  published per item.
