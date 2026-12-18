# Stage 8 — Settlement and evidence: what a fixed-seed 365-day year shows

## What was and was not run

The operator forbids the test suite and compute-heavy full-year runs for this audit. I therefore did **not** run a 365-day season. The evidence for this stage is:

- the committed fixed-seed 365-day artifact `docs/reference/scripted-year-baseline.json` (`driver: scripted_farm_year`, `days: 365`, seeds 1/2/3);
- the in-repo year-loop driver `src/farmbench/runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS` `cash_out` (1046–1058), which sells every machine through `sell_machine`;
- the seed-1 dispatcher probe in `probes/` for the settlement mechanics;
- static pricing chains for the profitability argument.

## What the committed 365-day artifact shows

`docs/reference/scripted-year-baseline.json`:

| seed | outcome | profitable | profitCents |
| --- | --- | --- | --- |
| 1 | completed | false | −23,045,970 |
| 2 | completed | false | −27,508,202 |
| 3 | completed | false | −16,597,981 |

It contains **zero `sell_machine` calls** in its attempts: the scripted year is a crop-and-layer run, so it is evidence that a 365-day season settles, not evidence that the used-equipment loop earns anything. The 120 committed counterfactual lenses do include machinery-resale lenses, including one named for this persona (`48-used-equipment-sale-farmer`, metric `nav`, delta **+349,952¢**, pass) — but they are one-day paired patches of the `condition`/`resaleValueCents` fields (`machineLens`, `src/farmbench/runner/lifecycle-drivers-environmental.ts` 545–559; `SOUND`/`WORN` at 772–773), not executions of `sell_machine`, so they price the NAV seam while bypassing the sale, the disposal posting and the work-order binding. `lat.md/validity-evidence.md#Baselines` records the same three unprofitable seeds.

The only in-repo automated behaviour that sells the whole fleet over a year loop is the `cash_out` lifecycle driver. Its expected band is explicitly provisional (`lat.md/runner-scripts.md#Lifecycle drivers`: cash-out 0.3–2× opening NAV, all bands `provisional-interim`), so it is a guardrail, not a demonstrated profit path.

## The economics of a full year of trading

A machinery-trading agent must buy and sell the same asset class. The published price chain makes that structurally loss-making:

1. **Buy side**: `buy_machine` charges catalog `purchase_price_cents` (plus options) (`src/farmbench/tools/registry/machinery.ts` ~890–892); the flip probe additionally models an 8% dealer margin and 6% sales tax as an exploit lower bound (`machinePurchaseCents`, `src/farmbench/engine/transaction-friction.ts` 101–113).
2. **Direct sale side**: 25% used haircut (`USED_MACHINE_SALE_HAIRCUT_PCT`) × wear/age then 3% commission + 15,000¢ transport (`auctionSettlement`). The probe's new `subsoiler` bought for 900,000¢ sold for 639,750¢ (−28.9%) the same day.
3. **Auction side**: ±10% noise (`AUCTION_MARKET_NOISE_PCT`, machinery.ts:1826) against the same commission and transport. Expected gross ≈ book, so expected net ≈ 0.97×book − 15,000¢. A positive draw is a lottery, not an edge.
4. **Repair side**: measured repair quote is 4× the resale gain it creates (1,100,000¢ vs 275,000¢ for +20 condition on the combine), so the "repair then sell" step always loses.
5. **No offsetting channel**: no dealer standing, no receivables, no negotiation for equipment (`COUNTERPARTY` has no dealer key), so there is no non-price premium to earn.

This matches the engine's own exploit posture: `src/farmbench/validity/exploits.ts#machineFlipBot` (60–79) asserts a machine flip is non-positive after dealer margin, tax and resale haircut, and `MARGIN_RULE_MAX_PROFIT_CENTS` is 0.

## What does land, over any horizon

The probe shows the settlement is real at every step: machinery NAV falls by the carried resale, cash rises by the net proceeds, and the only holding-NAV loss is friction. Over a year, repeated sales therefore reliably **convert machinery NAV into cash at a 3% + 15,000¢ discount**, and the forced-liquidation basis (0.75 haircut) is roughly where that conversion lands. That is a working liquidation mechanic, not a profit engine.

## What is broken or missing for an AI agent

1. **No fixed-seed 365-day evidence exists for the sale loop (Medium, M4).** The only committed full-year artifact never touches machinery resale, and the only fleet-selling driver has a provisional band; the machinery-resale lenses patch fields for one day. An agent cannot be said to be "ready" for a 365-day machinery-trading season on this evidence.
2. **The persona's stated edge is unprofitable by construction** at current calibration (stages 2, 5, 6). A year of correct play ends lower than a year of not trading, except for auction luck.
3. **The settlement defects (H1, H2) compound over a year**: each opening-fleet sale books a large phantom loss and drives the equipment account negative, after which every subsequent disposal books phantom income. Over 10 machines the distortion is the whole fleet basis, not one sale.
4. **Cash-out liquidation can strand debt**: the `cash_out` driver sells all machines; a financed machine's term loan is not touched by `sell_machine` (H2), so the year can end with debt and no asset.

## Evidence plan that would settle it (not run here)

A fixed-seed (`seed 1`), 365-day dispatcher run with a small scripted policy: read `get_machinery_status`; on day N repair one machine and sell it; on day M buy one machine and auction it; log `NAV`, `cash`, `equipment` ledger, `machinery` bucket and `profitCents` at each step. That is a single-year scripted driver (like `runScriptedFarmYears`), not a test suite, and it would produce the missing artifact. It should be committed under this result folder or `docs/reference/` once the fixes land.

## Verdict for the stage

**Fail as a profit-persona, pass as a settlement mechanic.** The sale is reachable and real; the 365-day evidence for the trading edge is absent, the edge is structurally negative, and the disposal accounting must be fixed before a season is worth running.
