# Stage 5 — Profit (heavy grazing vs rest + drench, withdrawal at sale)

**Question:** does a fixed-seed season show a real cost of heavy grazing versus
rest plus drench, with withdrawal respected at sale?

**Evidence classes:** `source-verified` + `runtime-probed`
([probe-profit.seed1.out](probes/probe-profit.seed1.out))

## Season arms (seed 1)

Both arms start from the same dispatcher-built opening state: 40 pasture acres,
two 20-acre paddocks, 20 range sheep (`H-002`), one 7-day graze bout on P-1
(load `0.35`), and the same routine programme in both arms (FEC + fly control
on day 1 and every 90 days; feed/water topped up symmetrically). The real
`createLivestockSystem` runs 365 night ticks; the ending state is priced with
real `computeNav`.

| Endpoint (day 365) | Heavy grazing (P-1 occupied all year) | Rest (21-day rotation) + drench |
|---|---|---|
| Paddock load | **0.35** (never decays while occupied) | **0.01** (floor) |
| Health | **0** | **58.19** |
| Head | **1** | **11** |
| Value (book) | 25,000c | 275,000c |
| NAV livestock bucket | 25,000c | 275,000c |
| NAV total | 21,708,409c | **21,860,566c** |

Interim checkpoints make the cost visible before the end:

| Day | Heavy health / head / realized loss | Rest+ drench health / head / realized loss |
|---|---|---|
| 120 | 82.29 / 15 / 652c | 99.24 / 17 / 0c |
| 240 | 64.28 / 8 / 391c | 99.91 / 16 / 0c |

**Verdict:** the season does show a real cost of heavy grazing. Rest plus
drench ends `+152,157c` of NAV, `+10` head and `+58` healthPct better on the
same seed and the same baseline programme. The mechanism is the
load → intake/health/realized-loss chain from Stage 4.

## Withdrawal at sale

From the seed-1 farm, after clearing the 6-day arrival standstill (clock day 8):

1. `manage_livestock action=drench product=wormer` → `RESISTANCE_RISK`
   (`efficacy 0.6`, blind because the day-1 FEC was <200 epg),
   `withdrawalTicks: 48`.
2. `manage_livestock action=sell head=1` → **`WITHDRAWAL_BLOCKED`** with
   `withdrawalTicksRemaining: 48`, `daysRemaining: 12`, blocking treatment
   `TRT-H-002-28` (`probe-profit.seed1.out#withdrawal`).
3. After +48 clock ticks, the sale is no longer blocked by withdrawal — the
   gate advances to `CERTIFICATE_REQUIRED` (movement certificate missing), i.e.
   the withdrawal leg cleared as designed.

So withdrawal is respected at sale.

## What the season reveals about the model

1. **Drench does not reduce the pasture load.**
   In the rest+drench arm, the day-30 drench left the paddock load exactly
   unchanged (`paddockLoadBefore: "P-1:0.232…"` →
   `paddockLoadAfter: "P-1:0.232…"`). The 152k gain is driven by rest and
   decay, not by the drench.
2. **FEC does not read the paddock.**
   The day-1 `fecEpg` was `75` while the paddock load was `0.35`; the tour
   later drew `620`/`447`/`1003` seemingly independent of the paddock
   (the tool uses a seeded draw scaled only by healthPct). The offer
   "FEC target ~525 epg" in the tick notice is not the lab result.
3. **The 7-day rest gift is a profit loophole.** Rotating every day would
   satisfy the 21-day gate in 3 days (3 × 7 gifted rest days) — the 21-day
   rest discipline is not actually enforced by rest time.
4. **Rest is cheap.** The season wins by simply leaving the paddock empty;
   no capital or tool cost is needed beyond the (unchanged) drench fee.

## Outcome

**Supported for the economics; qualified for the mechanism.** The lens's
financial signal is real and sizable (+152,157c NAV on seed 1) with withdrawal
enforced at sale. But the winning arm wins through rest and the 0.95 decay, not
through drench, and the 7-day restore gift weakens the intended rest discipline.
