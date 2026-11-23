# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show invariants holding, or are fractional-kg lots and t/cwt conversions recorded breaking it?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Dispatcher year completes | yes — 1460/1460 advancing calls, final clock year 1 day 1 morning | `main.ts` probe |
| Hub on final no-op state | `hubAssertionOk: true` | `main.ts` probe |
| Fractional/unsafe inventory lots in no-op year | none | `main.ts` probe |
| Fractional-quantity `sell_spot` | **accepted** — `grossQuantity: 1.5`, `paidQuantity: 1.5` | `rate.ts`, `frac-sell.ts` probes |
| Lot quantity after that sale | **998.5** (not a safe integer) | `frac-sell.ts` probe |
| Hub immediately after sale | `TypeError: state contains a negative or unsafe quantity: inventory.L-CORN-FRAC.quantity=998.5` | `frac-sell.ts` probe |
| Next `end_phase` | **throws**, dispatcher loop aborts | `frac-sell.ts` probe |
| Integer-quantity control sale | qty 10 → lot 990, `hubAfterSale: "ok"` | `frac-sell.ts` probe |
| Documented conversion helpers | fractional outputs, zero production callers | `main.ts` + caller scan |
| Scripted reference year | exit 1 (`Canonical JSON does not allow values of type undefined`) | CLI probe |

## What works

- The baseline world is sound: a no-op seed-1 year advances all 1460 phases, keeps all inventory quantities/values and money fields as non-negative safe integers, and passes the hub on the final state. The four-phase clock and settlement are not stubs.
- Integer-quantity sales settle real cash and reduce lots correctly (`qty 10 → cash +4409, lot 1000→990`), and the hub stays green.
- `lat.md/agent-readiness.md#V3 scenario sweep (current implemented state)` records that fractional-kg lots were previously discovered and then "quantized"; the current `harvestToInventory` `Math.round` (stage 2) confirms that fix is present and load-bearing — the hub rejects a `1.5` lot injected at stage 6.
- Money postings remain whole even when the quantity is not (stage 4), so the failure is specifically a quantity-integrity break, not a cents/overflow break.

## What is broken or missing for an AI agent

- **The suspected seam is live and reachable through the public tool surface.** A text-only agent calling `sell_spot` with a fractional quantity (natural after a t/cwt→kg conversion) gets `OK`, a real cash posting, and a fractional inventory lot. The next phase advance throws an uncaught `TypeError`, ending the run. This is exactly the "fractional-kg lot ... breaking the invariant" failure the audit prompt flagged, still reachable via the sale path even though the harvest path was fixed.
- **The t/cwt conversion path is advisory, not live.** No conversion tool exists and the documented helpers have no production caller (stage 2), so the agent cannot obtain a *guaranteed* whole-unit conversion through the tool surface; conversions it performs in its own reasoning can feed fractional quantities straight into `sell_spot`.
- **No evidence artifact records the break.** The run result contains a terminal hash and NAV but no invariant-violation event, no fractional-lot counter, and no notice naming the offending tool. The only record is an exception on the next tick.
- **The scripted reference driver currently fails**, so the published 365-day baseline cannot be regenerated in this tree as-is (noted as possibly transient due to concurrent edits; see F8).

## Fix

1. Fix F1 at the shared choke: add `Number.isSafeInteger(quantity)` to `src/farmbench/engine/markets.ts#assertSaleAmounts:505-512` so every `sellSpotLot` caller rejects fractional quantities with a typed `VALIDATION_ERROR` before posting cash or mutating the lot. Add a regression test asserting `sell_spot qty=1.5` leaves cash and lot unchanged.
2. Wire F2's `convert_units` tool and `toScaledInteger` into the conversion paths so the agent has an observable whole-unit conversion on the public surface.
3. Add a settlement evidence record (e.g. `safeIntegerSettlementAudit`) to the run result with counts of rejected fractional quantities, unsafe money, and conversion calls, and bind it into the reference-year artifact; re-run `bun run reference:year` once the scripted driver is stable.

## Evidence citations

`src/farmbench/engine/markets.ts#assertSaleAmounts:505-512`, `#sellSpotLot:376-444`, `#sellSpot:337-373`; `src/farmbench/engine/state/invariants.ts#assertNonNegative:853-979`; `src/farmbench/engine/harvest.ts#harvestToInventory:333-348`; `lat.md/agent-readiness.md#V3 scenario sweep (current implemented state):41`; probes `frac-sell.ts`, `rate.ts`, `main.ts`; CLI `farmbench run --driver scripted_farm_year --seed 1`.
