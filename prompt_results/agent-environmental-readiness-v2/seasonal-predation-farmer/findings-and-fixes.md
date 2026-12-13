# Findings and fixes - seasonal predation

Fresh source-only audit. Every finding is source-verified at file/symbol level
in the current tree. No runtime probe, dispatcher probe or live model provider
was run (RULES.md), so no finding claims a runtime outcome. Carried items were
re-checked against current source.

Summary: **1 High, 4 Medium, 3 Low**.

## P30-H1 - A predation kill removes head but not book value or a write-off

- Severity: High
- Evidence class: source-verified
- Where: `src/farmbench/engine/predation.ts#advancePredationNight` kill branch
  (`968-990`); `src/farmbench/engine/livestock.ts#createLivestockSystem`
  (`554-570`, write-down only for its own tick losses);
  `src/farmbench/engine/livestock-value.ts#livestockWriteOffEntries`;
  `src/farmbench/engine/systems.ts` (`194` livestock vs `204` labor, with
  `labor-system.ts:552` calling the predation pass)
- Why: the Night predation pass runs after the livestock tick in the same
  Night. The kill branch sets `head: remaining` but never touches `valueCents`
  and posts no ledger entry. The next tick's `headLost` compares already-reduced
  head, so it never catches up. `livestockNavValueCents` keeps the dead
  animal's value; a later sale removes all remaining value as sale book value,
  turning the kill into sales margin instead of a loss.
- Exact fix: in the kill branch, remove head and value together
  (`removeHeadAndValue(updated, head)`), accumulate the removed value, and post
  `livestockWriteOffEntries(removedValueCents)` through `postLedgerEntry` with
  the returned ledger, or persist a `pendingPredationWriteOffCents` the next
  livestock tick settles. Do not touch the injury branch.
- Regression, positive: a herd with 10 head and `valueCents: 100_000` suffers a
  Night kill; afterwards head is 9, value 90_000, and a 10_000-cent
  `losses`/`livestock` pair posts; NAV and the balance sheet fall by 10_000.
- Regression, negative: an injury-only or stress-only Night leaves
  `valueCents` and the ledger byte-identical, and a herd with no predation seam
  is unchanged.

## P30-M1 - The risk readout is phase-dependent, not the nightly probability

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/predation.ts#predationRisk` (`372-438`, draw at
  `384-390`); readout at `predationRiskView` (`668`) with `state.clock`; Night
  draw in `#advancePredationNight` (`925`)
- Why: the per-predator draw is keyed on `clock.phase`, and pressure is
  `0.7 + draw * 0.6`. A morning observation draws a different value than the
  Night pass, so the displayed band can be up to about 2x off the probability
  actually drawn that night for the same herd and day.
- Exact fix: make the draw phase-independent (fixed coordinate such as
  `'night'`, or year/day only), or have the view synthesize a Night clock.
- Regression, positive: for a fixed seed, herd and day, the morning risk read
  equals the probability used by that Night's draw.
- Regression, negative: controls/guardian/bedding still reduce the displayed
  value, and different days still give different bands.

## P30-M2 - Two `predationRiskBand` readouts disagree

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/observe-views.ts` (`3658`, model band, high
  >= 2%, medium >= 1%) versus `src/farmbench/tools/registry/foundation.ts#herdStatus`
  (`667-672`, event-count band, >= 3 high, >= 1 medium)
- Why: the same field name carries different meanings. A herd at 2.5% model
  risk with no history shows `high` in `get_observation` but `low` in
  `get_herd_status`; a fully controlled herd with three historical events shows
  `high` in `get_herd_status` but `low` in `get_observation`.
- Exact fix: in `get_herd_status`, derive the band from `predationRiskView` (or
  the `predationRiskBand` helper) and publish `historicalEvents` as its own
  field.
- Regression, positive: a herd with three past events but zero current risk
  reports the low/current band in both tools while `historicalEvents` is 3.
- Regression, negative: a herd without a predation seam emits neither band nor
  history fields.

## P30-M3 - Hygiene credit for disease introduction is floored at 1

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/predation.ts#predationIntroductionMultiplier`
  (`1056-1077`) -> `src/farmbench/engine/livestock-tick.ts` (`1110-1140`) ->
  `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (`294`)
- Why: clean bedding, zero pests, no carcasses and render disposal can produce
  a multiplier below 1, but the disease path clamps it with
  `Math.max(1, input.introductionMultiplier ?? 1)`. Hygiene can therefore only
  increase disease risk (up to 2x), never reduce it - half the promised
  predator/hygiene-to-disease feedback is inert.
- Exact fix: clamp only the neighbour-pressure product at 1 and apply the
  hygiene multiplier in `[0.75, 2]` directly:
  `annualRisk * clamp(hygieneMultiplier, 0.75, 2)`.
- Regression, positive: two otherwise identical herds, one with bedding 100 /
  pests 0 / render and one at baseline, give a lower annual risk for the clean
  herd.
- Regression, negative: a neglected herd (bedding 40, pests 8, uncollected
  carcasses) still gets a multiplier above 1 and higher risk, and a herd
  without a seam stays byte-identical.

## P30-M4 - The event cap permanently disables Night predation

- Severity: Medium
- Evidence class: source-verified
- Where: `src/farmbench/engine/predation.ts#MAX_PREDATION_EVENTS` (`118`) and
  `#advancePredationNight` (`922-924`); validation cap in
  `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState`
- Why: events are never pruned or reset per year. Once a long-lived herd
  records 24 events, the Night pass skips it forever, while `predationRiskView`
  keeps advertising live risk. The economic and narrative consequence silently
  stops.
- Exact fix: keep a rolling window
  (`events: [...current.events, event].slice(-MAX_PREDATION_EVENTS)`) or prune
  events older than the current year before the cap check; the invariant cap
  can stay.
- Regression, positive: a herd with 24 events records a 25th and the oldest is
  dropped, so the draw stays live.
- Regression, negative: below the cap, event order and ids are unchanged.

## P30-L1 - Realized loss is persisted but never published

- Severity: Low
- Evidence class: source-verified
- Where: computed at `src/farmbench/engine/livestock-tick.ts` (`846-876`) and
  persisted at `1754-1756` (`predationLossCents`, `realizedLossCents`,
  `thermalFactor`); no reader in `src/farmbench` (only the notice message at
  `916-927`)
- Why: the agent gets one transient notice but no queryable attribution, and
  non-Night ticks overwrite the fields with 0, so a morning read cannot see
  last night's loss.
- Exact fix: publish the fields in `get_herd_status` and the herd observation
  block, and only overwrite them on Night ticks (carry the last Night value
  otherwise).
- Regression, positive: after a Night with a fox raid the status shows the
  attributed cents until the next Night.
- Regression, negative: a Night with no loss shows 0 and a herd without a seam
  shows no fields.

## P30-L2 - `recordedKillHead` can never observe the predation pass

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/livestock-tick.ts` (`846-858`); system order
  `src/farmbench/engine/systems.ts` (`194`/`204`);
  `src/farmbench/engine/labor-system.ts` (`552`)
- Why: the tick counts kill events stamped with today's day, but today's
  predation events are written later in the same tick by the labor Night pass,
  so the count is always zero. It is dead reconciliation code, and the
  attributed predation loss covers only fox raids.
- Exact fix: move attribution into `advancePredationNight`, or read events
  stamped with the previous day's ordinal in the tick.
- Regression, positive: a kill on day N appears in the attributed loss read on
  day N+1.
- Regression, negative: no events gives zero attribution.

## P30-L3 - Duplicate identical controls stack without a guard

- Severity: Low
- Evidence class: source-verified
- Where: `src/farmbench/engine/predation.ts#installPredatorControl`
  (`703-753`, no uniqueness check) and efficacy combination (`406-413`,
  `1 - (1 - e)^n`)
- Why: installing `electric_fence` eight times costs 280,000 cents and drives
  control reduction to ~99.98%, with no removal path; the record cap then
  blocks other control types.
- Exact fix: reject an already-present `controlId` with `ALREADY_INSTALLED`
  (charging nothing), or cap the combined reduction per control type; add a
  removal action.
- Regression, positive: a second `electric_fence` install returns
  `ALREADY_INSTALLED` and charges nothing.
- Regression, negative: installing a different control (e.g. `lighting`) still
  stacks multiplicatively.

## Prior-run reconciliation

The earlier run's eight findings were re-checked: P30-H1 and P30-M1 to P30-M4
and P30-L1 to P30-L3 all still reproduce. The prompt's "resolved" note is
accurate for the seasonal band (both the Night draw and the readout consume
`PREDATOR_PROFILES` season) and for movement records on kills, but the kill
value settlement and the two divergent risk projections remain open.
