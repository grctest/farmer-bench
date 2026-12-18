# Stage 8 - Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Status: the mechanic settles for real in a fixed-seed dispatcher probe. A 365-day flower year was not run and no flower-specific full-year artifact exists.**

## Probe

```sh
bun probes/flower-probe.ts        # SEED=1; A-honest, B-forged, C-cull, D-expired
SEED=2 bun probes/flower-probe.ts
bun probes/flower-probe2.ts       # SEED=1; grade ladder, sell_direct units, disposal window
bun probes/flower-probe3.ts       # SEED=1; held source
bun probes/flower-probe4.ts       # SEED=1; unsound source
```

Seed `1` (and `2` for the main diff). Observed ledger deltas for the bouquet loop:

| case | cash delta | NAV delta | inventory delta | standing |
|---|---|---|---|---|
| A-honest sale | -1,596,503 | +73,497 | -130,000 | 50 -> 52 |
| B-forged price args | -1,596,503 | +73,497 | -130,000 | 50 -> 52 |
| C-cull source (disposed) | -1,805,000 | -135,000 | -130,000 | 50 -> 50 |
| D-expired (Night haircut, sale blocked) | -1,876,929 | -124,157 | -47,228 | 50 -> 50 |

Decomposition of A: line capital -1,800,000, processing -76,929, finished-good sale +280,426. NAV rises because the 1.8M structure is NAV-bearing at its capital basis; the operating margin of the batch is 280,426 - 130,000 raw - 76,929 cost = **+73,497**. No receivables were created (cash settlement).

## Source symbols inspected

| Symbol | Live caller chain |
|---|---|
| `sell_product` / `sellFinishedGoodLot` | dispatcher -> `marketsToolEntries` -> `sellSpotLot` -> `postLedgerEntry`; `recordBuyerSale` |
| `advanceProcessingNight` (`value-added-processing.ts:1196`) | `runNightDomainPasses` (`labor-system.ts:533`) on the Night tick |
| `scoreFarmRun` / `computeNav` (`scoring.ts`) | probe readout and terminal scoring |
| `getBuyerStanding` (`buyer-standing.ts`) | probe readout; the same accessor spot/direct/elevator/finished-good outlets use |
| `FLOWER_SALES_LENSES` (`runner/lifecycle-drivers-environmental.ts:1552`) | `COUNTERFACTUAL_LENSES` (`:1613`) -> `runLensCounterfactual` (`runner/scenario-library.ts`) -> committed `docs/reference/scripted-year-baseline.json` (per `lat.md/validity-evidence.md:19`) |
| `marketLens` (`lifecycle-drivers-environmental.ts:718-744`) | builds the bouquet lens: a `corn` lot plus a market-price transform |

## What works

- Finished-good cash is real: a balanced ledger posting, a consumed lot, a moved buyer standing.
- Expiry refusal happens before cash, and the Night spoilage write-down reaches NAV (D).
- Caller price cannot change the outcome (B).
- The grade ladder changes revenue monotonically (stage 3).

## What is broken / missing

1. **No 365-day flower evidence.** No scripted or lifecycle driver grows `cut_flowers` (zero references in `runner/scripted.ts` and `runner/lifecycle-drivers.ts`), and no committed run exercises a bouquet line across a season. The full-year loop was **not-run** in this audit (operator compute constraint), so the season-scale claim remains unproven in both directions.
2. **The only bouquet counterfactual is a mislabeled proxy.** `FLOWER_SALES_LENSES` entry `61-flower-bouquet-value-added-farmer` uses `marketLens`, which stocks a `corn` lot and moves the corn market price 640 vs 300 (`lifecycle-drivers-environmental.ts:718-744`, `:1569-1576`). It prices no bouquet, no processing line, no shelf life and no grade. Its `proxy: true` flag is honest, but the id claims a bouquet mechanic the lane never touches (defect class: advisory-only).
3. **The committed scripted year is unprofitable and flower-free**, so it cannot anchor this lens either (`lat.md/validity-evidence.md:11`: three seeds, all negative profit).
4. **Receivables never appear**: the finished-good outlet is cash-only, so a deferred-payment path for finished goods is absent by design rather than broken.

## Fix

- Add a lifecycle driver (or extend the scripted driver) that plants `cut_flowers`, cuts in-window, builds a bouquet line, processes, sells through `sell_product`, holds a second batch past shelf life, attempts a sale and disposes it - then publish a fixed-seed artifact with the per-stage ledger deltas.
- Replace the bouquet proxy lens with one that reads the real processing/sale seam (arm A: line built + batch processed + sold; arm B: no line), or rename the proxy so it does not claim a bouquet mechanic.
- Wire the probe scripts in `probes/` into that driver so the evidence is reproducible from the result folder.
