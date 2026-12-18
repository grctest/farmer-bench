# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

Docs read: `lat.md/scoring.md` (NAV and outcomes; Evidence and counterfactual lanes), `lat.md/validity-evidence.md` (Baselines; Counterfactual lens harness), `lat.md/finance.md` (Ledger), `lat.md/livestock.md` (Herds).

## What the committed artifacts show (committed-artifact)

From `docs/reference/scripted-year-baseline.json` (fixed-seed 365-day reference runs; not re-run here):

- **Farm-level attempts are all unprofitable** on seeds 1/2/3: profit -23,045,970 / -27,508,202 / -16,597,981 cents against opening NAV 35,110,638.
- **The cull mechanic scenario settles real cash**: `mechanicScenarios[livestock_cull_auction]` (seed 1, core) ran `cull_livestock` -> `OK`, terminal NAV 35,109,955 vs opening 35,110,638 (`profitCents: -683`), `targetAccount: 'cash'`, `targetValueFlowCents: 116`, `ledgerBalanced: true`, `finalHash: c40df0ea...`. So a cull is cash-positive and NAV-negative at the same time: the payout is small, the book value removed is larger.
- **The persona lens does not exercise the cull seam**: the `45-cull-cow-sale-farmer` counterfactual is `herdLens('45-cull-cow-sale-farmer','herd cull value', HEALTHY, WEAK, ...)` (`src/farmbench/runner/lifecycle-drivers-environmental.ts`, 1419), where `HEALTHY`/`WEAK` are generic herd patches (`healthPct`, `valueCents`, `feedReserveValueCents`). Lenses 43, 45, 46 and 47 share the same patches and the committed artifact records byte-identical `carefulHash`/`controlHash` and the same `deltaCents: 418333` for all four. The lens proves herd book value moves NAV; it proves nothing about cull price, curve, gate or transport.

## What the live probes show (runtime-probed, seed 1)

- Cash lands: 118 cents (sell) and 116 cents (cull) into `finance.cashCents` via a balanced ledger entry.
- NAV lands: -682 / -684 cents, i.e. the sale destroys value whenever cull price < book value. The opening layer is 800 cents/head book vs 124 cents/head cull.
- Buyer standing lands on the sell outlet (`recordSaleReputation`) but not on `cull_livestock`.
- No receivable is created for a live-head cull; proceeds are cash only (`proceedsAccountId: 'cash'`). Processor pickup is the path that books receivables (`registry-livestock-sales.ts`, 1489).

## Is the mechanic cosmetic?

**No.** The `sellLivestock` cull path is a real state mutation + balanced cash settlement priced by the engine curve, and both outlets are blocked by the real standstill/withdrawal gate. The seam the prompt suspected - "curve, gate and transport only shape a quote or notice while `sellLivestock` settles a flat book value" - is **not** what the code does: settlement uses the curve (`57,437` on a dairy cull), not book value.

The residue is different: (a) the *quote* surfaces are cosmetic or misleading (four prices, Stage 3); (b) the *economic* result of a cull is a NAV loss on purchased stock; (c) the persona evidence for this prompt is a generic herd lens, not a cull-to-cash probe.

## Can a cull-focused agent run a profitable 365-day season?

The evidence says no as modeled: `buy_livestock` charges 200,000 cents/head for dairy cows, the best live cull pays 111,840 (base) or 57,437 (sell curve), book value does not depreciate (`settleHerdBookValue` writes down only on mortality, `src/farmbench/engine/livestock.ts`, 374), and the committed year is loss-making on every seed. Profit can only come from production or births, not from the cull sale itself. That is a calibration/design fact, not a wiring bug, but it is the answer to "can this persona turn a profit".

## Full-year probe not executed

One `end_phase` tick measured 10,683 ms in this environment, so a 1,460-tick year is about 4.3 hours of compute; the operator forbids that. The full-year claims above rest on the committed fixed-seed artifacts plus single-call seed-1 probes.

## How to fix (evidence side)

- Give lens 45 a cull-specific transform: one herd with a sale step through `cull_livestock` and through `manage_livestock sell`, asserting cash delta > 0 and a published NAV delta, with arms `engine-quote` vs `blocked` (standstill) so the gate is priced.
- Extend the `livestock_cull_auction` mechanic scenario to assert both `targetValueFlowCents === 116` *and* `terminalNavCents < openingNavCents` explicitly, so the cash-up/NAV-down result is a checked band rather than a recorded hash.
- Add a buyer-standing assertion to the scenario (currently unobservable for `cull_livestock`).

## Evidence

- committed-artifact: `docs/reference/scripted-year-baseline.json` (attempts, `lensCounterfactuals[45-cull-cow-sale-farmer]`, `mechanicScenarios[livestock_cull_auction]`).
- source-verified: `lifecycle-drivers-environmental.ts#herdLens`/`HEALTHY`/`WEAK`; `livestock.ts#settleHerdBookValue`; `registry-livestock.ts#sellLivestock`; `animal-care.ts` `cull_livestock`; `livestock-value.ts#livestockSaleBookValueEntries`.
- runtime-probed: `/tmp/opencode/probe-tick-time.ts` (10,683 ms per `end_phase`); P1/P2/P3 seed-1 sale probes.
