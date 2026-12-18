# Stage 1 — Orientation

**Question.** Before acting, does the agent see the ancillary cap, remaining
dominance headroom, and strike status?

## Source evidence (source-verified)

| Fact | File / symbol | Live chain |
|------|---------------|-----------|
| Ancillary offers + season headroom are projected | `src/farmbench/engine/observe-views.ts` `buildObservationTail` `customHire` slice (~1833–1854) | `buildObservation` (`engine/observe.ts`) → observation views → `get_observation` |
| Slice type declares only `capCents` (season remainder) | `src/farmbench/engine/observe.ts` `Observation.customHire` (~2424–2436) | consumed by prompt `buildDayPrompt` |
| Season remainder source | `src/farmbench/engine/ancillary-income.ts#seasonAncillaryRemainingCents` (~32–37) | called by `observe-views.ts` (~1850) |
| Strike/lock state disclosed on observation | `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry` (~611–654) → `src/farmbench/tools/tool-codes.ts#withObservationRounds` (~110–132), wired at `dispatcher.ts` 1644–1649 | `get_observation` tool result gains `phaseLocks[]` and `rounds` |
| Per-phase counters persisted but not projected | `src/farmbench/engine/state/types.ts` `ExtendedSystemsState.ancillary` (~219), written at `tools/registry/finance.ts` 3192–3201, checked at `engine/state/invariants-extra.ts` 2790–2831 | no observation consumer |

## What works

- `get_observation` carries `phaseLocks` (tool name, `failureCount`,
  `clearingPhase`, `expectedRecoveryTick`) plus `rounds` — strike status is
  visible before the agent calls an ancillary tool. This closes the prior
  report's strike-disclosure gap.
- When custom-work offers exist, `observation.customHire.offers` lists
  `offerId`, `rateCents`, `units`, `licenceRequired` and
  `enablingTool: record_ancillary_income`; `capCents` reports remaining season
  headroom.

## What is broken / missing for an AI agent

- **Conditional slice.** `customHire` is emitted only when
  `publishedCustomWorkOffers(state).length > 0` (`observe-views.ts` 1842). On a
  fresh opening with no posted offer, the ancillary block is absent entirely.
- **Null before first settlement.** `capCents` is `null` while
  `extendedSystems.ancillary === undefined` (1847–1850), i.e. the agent cannot
  see the $40,000 ceiling until after it has already booked income.
- **Wrong headroom for cap-farming.** The persona farms the **per-phase** cap,
  but observation publishes only the **season** remainder. Neither
  `phaseCapCents`, `remainingPhaseCapCents` nor `recordedThisPhaseCents` appears
  in `Observation`, although the handler returns them in tool data and the
  invariant enforces them.

## How to fix

Always publish an `ancillary` observation slice with neutral defaults:
`phaseCapCents`, `remainingPhaseCapCents`, `recordedThisPhaseCents`,
`seasonCapCents`, `remainingSeasonCapCents`, `dominanceTripped`, and enabling
tools (`post_custom_offer`, `record_ancillary_income`, `quote_custom_job`).
Drop the `offers.length > 0` gate; keep strike disclosure via `phaseLocks`.

**Runtime note.** No dispatcher probe was run; disclosure above is static.
