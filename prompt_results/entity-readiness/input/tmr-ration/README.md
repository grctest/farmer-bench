# TMR ration — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Medium — Medium — Incomplete ration is priced, not refused (Medium).

**Entity under audit.** The purchased `tmr-ration` feed product and the herd state it feeds; unrelated feed products are in scope only where the ration directly depends on them.

**Re-run basis.** Every claim was re-derived from current `src/` on this re-run (2026-11-28). No `bun test`, check chain, dispatcher probe or live provider was run.

## Bottom line

- **Overall: Partially functional.** `evaluateRation` reads `TMR_COMPONENTS`/`SPECIES_RATIONS` on a live path from persisted feed-lot components, ration completeness changes gain and milk volume, and the 7-day TMR top-dress is live. The component gate prices incomplete mixes rather than hard-refusing them, a label-only TMR lot is accepted as complete, and milk fat/protein components do not respond to ration.
- **Technical support: partially source-supported** (purchase → feed lot → completeness → gain/milk volume → settlement all live).
- **Economic results: not verifiable (source-only).**

## Persona / evidence policy

Fixed seed **1001** (analytical frame), ruleset `standard`, canonical opening with a dairy herd, horizon 365 days; no assumption that seed 1 or generic reference profitability proves the entity. Labels: **source-verified**, **committed-artifact** (dated reference only), **runtime-probed** (none — no operator authorization), **historical** (prior reports). No runtime success claimed.

**Catalog (source-verified):** `feed.json` `tmr-ration` = 45¢/kg, supplier `null`, note "made on-farm with `mix_tmr`; top-dresses dairy yield for 7 days", provenance estimate/low.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Catalog identity | [stage-01-catalog-identity.md](stage-01-catalog-identity.md) | row + price from catalog authority |
| 2 Purchase and lot | [stage-02-purchase-lot.md](stage-02-purchase-lot.md) | one expense, uniquely identified lot |
| 3 Component gate | [stage-03-component-gate.md](stage-03-component-gate.md) | completeness priced, not refused |
| 4 Growth or milk reach | [stage-04-growth-milk-reach.md](stage-04-growth-milk-reach.md) | gain + milk volume live; components advisory |
| 5 Switch discipline | [stage-05-switch-discipline.md](stage-05-switch-discipline.md) | 7-day penalty live and state-stamped |

- [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Medium — Medium — Incomplete ration is priced, not refused (Medium).

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `F-01` — Medium — Medium — Incomplete ration is priced, not refused (Medium)
- `F-02` — Medium — Medium — Label-only TMR lot is complete (Medium)
- `F-03` — Low — Low — Milk-component leg is advisory-only (Low)
- `F-04` — Low — Low — Economics not attributable (Low)

Resolved since the prior audit:

- Live component authority — **Re-verified fixed:** `evaluateRation` is fed the persisted wagon-mix list, completeness scales gain/milk volume, and the 7-day switch penalty is stamp-based; `normalizeCalibratedSpeciesId` (`calibrated-livestock.ts`) is the species authority

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
