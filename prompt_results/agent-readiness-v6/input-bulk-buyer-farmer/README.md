# Input bulk-buyer farmer — audit index (65)

Persona: procurement timer — watch macro signals, buy fuel/fertilizer/
chemicals in bulk within caps, keep yard tank and sheds full through shocks.
365-day horizon; would-be probe seed `--seed 1`.

## Verdict

- **Overall: Partially functional**
- **Technical support: Partially functional** (source-verified). Bulk fuel
  (yard tiers, cumulative 2,000 L cap, delivery), bulk inputs (coop tiers,
  caps, rationing) and shock revalidation are live. Energy macro leg is dead,
  two default suppliers publish no bulk tiers, and the payable wall omits
  prepaid scheduled deliveries.
- **Economic viability: Not verifiable / not established.** No runtime probe
  (no authorization). Committed reference is unprofitable on seeds 1–3
  (`README.md:3`, committed-artifact) and does not settle persona profit.

Evidence: **source-verified** / **committed-artifact** / **historical**
(prompt notes) / runtime-probed (none).

## Files

| Stage (§3) | Document | Summary |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Partial — quotes/on-hand/in-transit/ETAs/tank visible; standing fill + energy signal absent |
| 2 Macro pricing | `02-macro-pricing.md` | Partial — commodity leg live and shared; **energy leg never fed (IB-04)**; yard-fuel 120c floor diverges on dips |
| 3 Bulk fuel | `03-bulk-fuel.md` | Mostly functional — tiers 2%/5%, cumulative cap, delivery live; `grade` ignored on yard restock |
| 4 Bulk inputs | `04-bulk-inputs.md` | Partial — coop tiers live; **chemical_dealer/fuel_terminal empty tiers (IB-03)**; exact-threshold orders lose discount via 90% fill |
| 5 Shocks | `05-shocks.md` | Functional — IB-01 resolved confirmed; rationing/refunds live |
| 6 Cash interplay | `06-cash-interplay.md` | Partial — carry charge wired (IB-02 resolved) but shock-only/all-lots/silent; **payable wall omits prepaid deliveries (IB-05)** |
| 7 Profit | `07-profit.md` | Path source-verified; persona economics not established |

`findings-and-fixes.md`, `verification.md` follow the same pattern as prompt 64.

## Top findings

1. **Medium (IB-04, still open) — energy beta dead:** no caller passes
   `energyMovePct`; diesel beta 0.6 / fertilizer 0.25 never move a quote.
2. **Medium (IB-03, still open) — empty bulk tiers** for `chemical_dealer`
   and `fuel_terminal` in `catalog/data/products/manifest.json:84,104`.
3. **Medium (new) — exact-threshold bulk orders lose their discount:**
   tier gated on fulfillable (≈90% at neutral standing), not requested qty.
4. **Medium (IB-05, still open) — `input_delivery` absent from payable wall**
   (`PAYABLE_SCHEDULED_KINDS`, obligations-night.ts:51); fix must surface
   prepaid deliveries without double-counting them as future payables.
5. **Medium (new) — three diesel price paths diverge:** yard delivery floors
   base at 120c/L, pump and `order_input` diesel do not; `order_input` diesel
   has no bulk tiers at all while `refuel` does.
