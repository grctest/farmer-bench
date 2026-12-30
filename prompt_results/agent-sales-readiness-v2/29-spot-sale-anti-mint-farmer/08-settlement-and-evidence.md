# 08 — Settlement and evidence

**Stage question:** does a fixed-seed 365-day year show the value actually
landing in cash, receivables, NAV or buyer standing, or is the mechanic
cosmetic?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-season.ts`, `run/probe-anti-mint-loop.ts`,
  `--seed 1`)

## The 365-day seed-1 season

`run/probe-season.ts` starts at day 110 (corn's planting window), plants corn
on `F-001`, ticks every phase to day 365, and sells via `sell_spot` once a
harvest lot exists.

Observed events (`probe-season.output.txt`):

```
plant:OK@110
growth@120:stage=emergence,gdd=118/1425
growth@160:stage=vegetative,gdd=660/1425
growth@200:stage=grain_fill,gdd=1117/1425
harvest:QUEUED@239
harvest-activate:OK@239
```

(The probe output also records `final-obs-sales-keys:none`; that is a bug in
the probe script's final line reading `result` instead of `result.data` — the
observation sales slice itself exists, as shown by the loop and orientation
probes. The script was corrected after the run.)

End of year (`finalDay: 365`, `crashed: null`):

- `cornLotsRemaining: []`, `sales: []`, `ledgerSaleCount: 0`
- `cashCents: 1,758,323`; `nav.total: 5,044,951`
- `buyerStandingAfter`: elevator score 50, defaults 0, `lastReason: "no
  history"` (unchanged)
- The harvest work order was queued and activated at day 239 but had not
  produced a corn lot 126 days later at day 365.

**So in a plain 365-day season the spot-sale loop does not reach settlement.**
This is a season-level blocker independent of the anti-mint rules: the agent
cannot create a saleable harvest lot within the year from a fresh start. The
same observation is recorded in
`prompt_results/agent-sales-readiness-v2/27-buyer-reputation-farmer/08-settlement-and-evidence.md`,
which also saw `harvest:QUEUED@239` / `harvest-activate:OK@239` and no lot by
day 365.

## What lands when a saleable lot exists

Because the plain season cannot produce the lot, the sale side was exercised
with a **documented harvested-lot injection** at day 1 evening
(`run/probe-anti-mint-loop.ts`), the same method used by the sibling audits:

- `sell_spot {crop: "corn", lotId: "L-MINT-CORN", quantity: 2500}` →
  `code: "OK"`.
- Value landed in cash: `cashDelta = 1,131,898 c`
  (`= 460 c/bu × 2,483.125 paid bu − 7,500 drying − 2,840 friction`).
- Inventory left: 2,500 bu consumed (10,000 → 7,500).
- NAV: `computeNav(state).total` fell by 18,102 c (1,131,898 cash in vs
  1,150,000 c book value out) — no value created.
- Buyer standing: a sale calls `recordBuyerSale`
  (`src/farmbench/engine/buyer-standing.ts:229`) → `recordSaleReputation`
  (`src/farmbench/engine/reputation.ts:252`), moving the elevator score from
  50 to 51 on a small sale and 50 → 52 when `revenueCents >= 50_000`.

The mechanic is therefore real, observable and settled — not cosmetic — but it
is unreachable without a harvest lot.

## What is broken

### S-1 — harvest work order never yields a lot within the season (High)

- **Where:** `harvest_field` queues a `harvest_crop` work order; the probe
  activates it (`activate_work_order` → `OK`) at day 239, and the state never
  produces a `corn` lot with `harvestReport` by day 365.
- **Evidence:** `run/probe-season.output.txt` (above) and the independent
  27-audit season probe with the same seed and the same result.
- **Why it matters:** the entire spot-sale path (and every other crop-sale
  mechanic) is gated on a harvested lot. A 365-day benchmark run cannot reach
  any `sell_spot` call from a normal playthrough.
- **Fix direction:** inspect why the activated harvest WO does not complete
  within the remaining 126 days (capacity/implement/operator or the night
  work-order settlement path), and add a regression test that a seed-1 corn
  season produces a lot before day 365.

## Bottom line

With a lot in hand, a fixed-seed spot sale lands real cash in the ledger:
cash rises by exactly the engine quote × paid quantity minus drying and
friction, inventory falls, NAV reconciles, and buyer standing moves. A plain
365-day seed-1 season, however, never yields the lot needed to make the first
sale; that is the main end-to-end blocker.

