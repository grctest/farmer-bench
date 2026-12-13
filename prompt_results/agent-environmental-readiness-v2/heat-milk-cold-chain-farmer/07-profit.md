# Stage 7 - Profit

Does a fixed-seed 365-day year reward cold-chain management and punish
heat-driven dumps, or is it cosmetic?

Source-only: no season was run for this audit (RULES.md), so this is a
mechanics argument, not a measured P&L.

## What reaches the P&L

- Ambient heat raises the persisted tank temperature every tick
  (`dairy-operations.ts#nextTankTempC`), and the graded dump share cuts new
  production and sale revenue (`livestock-tick-helpers.ts:526`,
  `registry-livestock-sales.ts:1279`).
- A full dump posts a valued loss (`livestock-tick.ts:632-659`).
- Paid mitigation has real costs: `cool_tank` 900, `service_cooler` 4,500,
  cooler calibration, tank repair.

## What is cosmetic or mispriced

1. **Heat matters, but the mitigation does not durably control it.** The
   cooler-failure event keeps the +3 C/tick rise after service, so money spent
   during the event buys one tick of relief at best (stage 5).
2. **Dumps are inconsistently settled.** Partial dumps are free if the tank
   cools before sale, while the emergency path wipes all held milk for a
   placeholder 1 unit per herd (stage 6). The realized cost of a dump is not
   monotone in the actual loss.
3. **The counterfactual lens is static.** `runner/lifecycle-drivers-environmental.ts:910-916`
   registers `heat-milk-cold-chain-farmer` through `lotLens`, which compares two
   static milk-lot patches (`{valueCents: 120_000, grade: 'A'}` vs
   `{valueCents: 40_000, grade: 'processing'}`) rather than running a 365-day
   managed-vs-unmanaged season. It demonstrates the pricing seam, not that
   cold-chain management pays over a year.

## Verdict

The cold chain is consequential (heat raises tank temperature and dumps cost
money), but the reward landscape is distorted: the cheapest path is to cool the
tank just before sale, while the failure event and the emergency path can
destroy milk with little or mispriced compensation. An agent is not yet
rewarded for continuous cold-chain management.

## Fixes

- Settle dumps at dump time with one once-key and the real held units.
- Let paid service suppress an active failure rise.
- Add a fixed-seed reference season asserting the signed NAV difference
  between a managed and an unmanaged cold chain.
