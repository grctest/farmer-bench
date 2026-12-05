# 97 Stage 8 — Profit and repeatability

Seed `1` / single ruleset / 365d. Runtime not re-probed; arithmetic is **source-derived**.

## Settlement trace (where it would post)

- Capital: `equipment` debit / `cash` credit; structure resale = capital (stage 3).
- Batch: `inventory` debit (labour+energy+packaging) / `cash` credit; output lot booked at consumed raw value + costs (`value-added-processing.ts:763-768`) — no register margin is booked.
- Sale (if reachable): `sell_direct` → `settledLotPriceCents({valueCents: lot.valueCents, marketPrice: channelPrice})` → payable `min(booked/kg, grade-adjusted quote)` (`market-channels.ts:1078-1089`; `market-sale-paths.ts:609-612`).
- Spoilage/disposal: `losses` write-downs (stage 5).

## Source-derived arithmetic (bouquet, per input bunch of `cut_flowers`)

- Input mass: 0.8 lb = 0.3629 kg. Output: ×0.92 = 0.3339 kg. Register: 4,200c/kg → 1,402c max headline.
- Processing cash cost: labour 40 min/kg × 0.3629 kg × 25c/min ≈ 363c; energy 60c/kg ≈ 22c; packaging ≈ 1c. Total ≈ 386c/bunch.
- Booked output value/kg ≈ (raw booked value + 386c) / 0.3339 kg. `sell_direct` payable is capped at that booked value — so gross cash margin on the direct outlet is **≤ 0 before channel labour, capital recovery, and spoilage**, by construction (VA-08). The only outlet that pays the register (`sell_product`) is unreachable (VA-07, VA-11).
- Capital recovery needs ≈1,800,000c (bouquet line) from a margin the live outlets cannot pay.

## Verdict for this stage

| Gate | Verdict |
|---|---|
| Settled/durable | Partial — postings are balanced and once-keyed where reached; no finished-good sale posting exists in production runs |
| Repeatable | Partial — second batch mints fine; second *sale* equally impossible |
| Economical | **Fail** — technical support and economics both fail for the persona; generic reference profitability (README: seeds 1–3 unprofitable) proves nothing either way and is not relied on |

Technical: **Not functional**. Economic: **Not viable as wired**.
