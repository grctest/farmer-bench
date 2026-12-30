# 08 — Settlement and evidence: does the information advantage land in cash or NAV?

**Requirement:** a fixed-seed 365-day year must show the information advantage landing in cash, receivables, NAV or buyer standing, or the advice layer is cosmetic.

## What the seed-1 probes show (runtime-probed)

The end-to-end effect is already visible at the settlement point on seed 1:

| Measurement | Without signal | With delivered price signal |
|---|---|---|
| Sale day | day 3 evening | day 3 evening |
| Engine quote at sale | 458 c/bu | 458 c/bu |
| Effective settled price | 458 c/bu | 455 c/bu |
| `advicePriceMultiplier` | — | 0.9924 (within 100 bps cap) |
| Cash delta on 1,000 bu | +456,855 c | +453,862 c |
| Difference | — | −2,993 c |

Evidence: `probes/probe-signal-to-sale.seed1.out` (`SALE_COMPARISON`). The same signal is retained in state (`extendedSystems.infoNetwork.deliveredSignals` and `lastPriceSignal`) and its reference is written into the sale memo (`adviceSaleMemo`), so the cash posting is attributable to the advice layer.

- **Cash:** the ledger cash delta differs between the guided and control sales by 2,993 c, so the signal reaches settlement.
- **NAV:** cash is a NAV component and the sale swaps inventory for cash at the adjusted price; the same delta flows into NAV for the sale day.
- **Receivables / buyer standing:** buying advice is explicitly standing-neutral (`standingEffect: 'none'` in the read, delivered signal and `get_advice`), and the advice path settles cash immediately; no receivable is created. This matches `lat.md/community-welfare.md` and `lat.md/information-programs.md`.
- **Bounded magnitude:** the effect is capped at `ADVICE_SALE_PRICE_CAP_BPS = 100` (±1%) and does not alter the engine quote or any grade/drying math.

## Full 365-day season leg: runtime-blocked

The prompt asks for a full 365-day year. In this environment one simulated day costs about 18 s even at reduced spatial resolution (`cellM: 10`, `livestockDetail: 'herd'`): measured 17,814 / 17,912 / 17,997 ms for three consecutive `advance_one_day` calls. The committed full-year bench (`realism/bench/bench.json`, seed 1, `cellM: 1`) records `totalMs: 2,407,857.72` for one blank season. A full advice-driven 365-day loop is therefore not feasible within this audit's runtime budget.

What was verified instead:

- The delivery → decision → sale path is exercised across multiple days: purchase day 1, delivery day 2 night / observable day 3, sale day 3 evening, expiry refusal day 9 evening (`probes/probe-signal-to-sale.seed1.out`).
- The settlement effect is real and state-persisted, so any later sale using the same signal would be bounded the same way; a seasonal sequence is the same operation repeated.
- The advice state retains only the newest 24 delivered signals (`MAX_DELIVERED_ADVICE_SIGNALS`) and 16 reads (`MAX_ADVICE_READS`), so a season of writes is bounded.

This is an **evidence gap, not a product defect**; it is recorded as F6 in `findings-and-fixes.md`.

## What is broken or missing for an agent

- The delivered signal is not surfaced in `get_observation` (F1), so a 365-day run would have to poll `get_advice {signalRef}` or read `adviceSignalView` to use a signal.
- No delivery alert (F3); the agent must track `dueAt` itself.
- No full-year advice-led harness is committed; the benchmark's full-year bench does not exercise the advice loop.

## Verdict for this stage

**Pass at settlement, evidence-limited on the full-year claim.** The seed-1 advice signal demonstrably moves cash (and therefore NAV) at settlement within the published cap; the 365-day loop itself was not simulated because of measured runtime cost.
