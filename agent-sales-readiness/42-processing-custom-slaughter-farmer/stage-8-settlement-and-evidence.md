# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed 365-day year shows dressed value landing in cash, receivables, NAV or buyer standing, or whether the mechanic is cosmetic. A seed-1 direct tool probe proves the send→receivable→cash chain is real. The committed reference year reproduces exactly under this environment but never calls `send_to_processing`, so it cannot evidence the processing path; processing value also never touches buyer standing on the persona's tool.

## What works

- **Verified working chain (F-07):** seed-1 `invokeTool` send posted a 776-cent receivable and reduced herd head; night settlement credited `receivables` 776 and consumed the scheduled item on day 16; `finance.cashCents` is recomputed from the ledger (`market-system.ts:686-693`). The value is real cash, not a notice. [[lat.md/validity-evidence#Baselines]]
- The committed `docs/reference/scripted-year-baseline.json` was reproduced exactly by the seed-1 `scripted_farm_year` probe: `finalHash 514420dec7…`, `profitCents 427967`, `terminalNavCents 21561967`, `ticks 1460`, `profitable true`. NAV settlement uses `computeNav`/`forcedLiquidationNav` (`src/farmbench/engine/scoring.ts`), and scoring reports both bases. [[lat.md/scoring#NAV and outcomes]]
- Profitability is documented as external-calibration work in [[lat.md/validity-evidence#Baselines]], and the seed-1 script is currently profitable, so a profitable fixed-seed year exists (driven by crops/eggs, not processing).

## What is broken or missing for an AI agent

- **F-08 — probe outcome (Info):** the brief predicted `EIO reading .../rng.ts`; in this run the seed-1 smoke, driver and direct tool probes all succeeded. Recorded honestly as a real result, not a simulated failure. The EIO flakiness caveat remains, but runtime unreproducibility was *not* observed here.
- **No processing evidence in the committed baseline.** `src/farmbench/runner/scripted.ts` sells crops via `settle_elevator` (`:605-616`) and eggs via `sell_product` (`:618-630`) but never invokes `send_to_processing` or `processor_delivery`; terminal `receivables: 0` in the probe. There is no seeded counterfactual asserting that a processing sale raises cash/NAV versus a control, so the committed evidence cannot confirm the persona's edge.
- **F-06 — no buyer-standing effect.** `send_to_processing` never calls `recordSaleReputation` (imported at `markets.ts:58` but used elsewhere, e.g. `:539` for elevator). The `sell_product` processor channel *does* record reputation (`registry-livestock-sales.ts:753`), so on the persona's path dressed value never reaches buyer standing.
- **F-09 — doc/artifact contradiction.** [[lat.md/validity-evidence#Baselines]] says the script is "profitable on one of the three seeds" and "unprofitable on all three seeds", while the committed artifact (and the seed-1 probe) show all three profitable. An agent using the docs to size expected returns gets contradictory evidence.

## How to fix

- Add a seeded `processing_sale` lifecycle/driver scenario that calls `send_to_processing`, advances past due day, and asserts cash/receivables/NAV move by the dressed value; publish its score band and a counterfactual versus a no-processing control. [[lat.md/validity#Publication gates]]
- Call `recordSaleReputation` from `send_to_processing` with the engine payout so processing value reaches buyer standing, consistent with `sell_product`.
- Reconcile [[lat.md/validity-evidence#Baselines]] with the committed artifact so baseline profitability claims match the published numbers.
- Keep the seed-1 probe as a committed regression; add a note that EIO may reappear on the shared mount and retry accordingly.

## Evidence

Source-verified: `market-system.ts:641-701`; `scoring.ts#computeNav/#scoreFarmRun`; `scripted.ts:605-630`; `markets.ts:58,539` (no call in `1367-1628`); `registry-livestock-sales.ts:753`; `docs/reference/scripted-year-baseline.json:14-45`; `validity-evidence.md:11`. Probe results (seed 1): smoke `smoke_completed`, phasesAdvanced 4; driver `run completed`, 1460 ticks, hash `514420de…`, profit 427967; direct tool send/settle as in stages 2/7. [[lat.md/agent-readiness#Sales and valuation prompts]]
