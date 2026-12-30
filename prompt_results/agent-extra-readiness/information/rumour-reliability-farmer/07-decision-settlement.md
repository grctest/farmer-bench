# 07 — Decision and settlement

**Stage question:** does acting on a rumour or flag change a work order or a
settled outcome?

## Rumours: no

- `seededBriefingRumours` has only two live callers: `get_observation`
  (`tools/registry/observe.ts:370`) and the UI-only `townBoardRumours`
  (`engine/info-network.ts:837` → `_elysia/app/src/sessions/observation.ts:6122`).
- No engine system, work-order builder, market, or settlement module reads
  `RumourItem.reliability`, `.confidence` or `.claim`. A repository-wide search
  for `RumourPriceClaim` / `price_movement` shows the type is only constructed
  in `info-network.ts` and projected by the town board.
- Every rumour carries `stateChange: false`; the contract is observation only.
- Result: a rumour cannot change a work order or a settled outcome; the agent
  must translate it manually into a decision.

## Flags: only indirectly, via the advice value

- The flag changes `adviceObservation.value` (P4: 378.97 → 401.53 for
  extension price, -0.2 → -0.15 for yield).
- The only downstream settlement consumer of an advice `value` is
  `adviceSalePriceMultiplier` (`engine/market-advice.ts:563`), used by
  `sell_spot` after a delivered, fresh, price-topic signal is resolved.
- But the multiplier is capped at ±100 bps (`ADVICE_SALE_PRICE_CAP_BPS`) and
  the advice value is far from the engine price in the probe, so both arms
  clamp to the same `-1%` and the settled price is identical (`455` cents for
  both arms; engine corn 460).
- The frost work-order gate also consumes a delivered frost signal value and
  could in principle flip near the threshold; storm is categorical (grounded
  `topicData`), so its verdict is unaffected by the noise/fidelity change
  (`tools/registry-work-orders.ts:1090-1145`).

## Runtime probes (seed 1)

| Check | Result |
|---|---|
| `get_advice` errorBand without flag | `0.5` (yield) / `103.75` (price) |
| `get_advice` errorBand with flag | `0.25` (yield) / `82.5` (price) |
| `adviceSalePriceMultiplier` (corn 460, baseline 378.97) | `0.99` → 455 |
| `adviceSalePriceMultiplier` (corn 460, with flag 401.53) | `0.99` → 455 |
| same settled price | `true` |

## Fixes

- If a rumour is meant to settle something, add an explicit consumer (for
  example a bounded market/next-day price shift or a persisted signal that
  `sell_spot`/contracts can resolve) and document the confidence-to-size
  mapping; otherwise keep the trust signal clearly advisory in the tool
  description.
- For flags, add a decision-level consumer so the "flag effect" is not only
  precision: e.g. feed `adjustedRiskRate` into the relevant work-order risk
  check or a published event-yield modifier, with a test proving the A/B work
  order differs.
- Widen the advice sale cap or narrow the noise scale if the flag is intended
  to change spot prices reliably — today the cap hides the flag effect.

## Evidence

- `source-verified`: `tools/registry/observe.ts:370`,
  `engine/market-advice.ts:527-590`, `tools/registry-work-orders.ts:1090-1145`,
  `engine/observe.ts:5726-5729`.
- `runtime-probed`: P4, P5 in [verification.md](verification.md).
