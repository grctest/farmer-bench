# Gate 1 — Triggerable and reachable

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Element | Evidence |
|---|---|
| Plant `alfalfa` | Catalog window Aug 10–Sep 10 (`src/farmbench/catalog/data/crops/alfalfa.json:12`); planting tool `registry-work-order-planting.ts` |
| Final planting date | `FINAL_PLANTING_DAYS.alfalfa = 250` (`timing-curves.ts:965`) |
| Per-cut GDD | Catalog 1,000 °C·d base 5 / upper 30 per cut (`alfalfa.json:4`) |
| Cut windows | Catalog harvest months 5, 6, 8, 9 (`alfalfa.json:38`) |
| Forage cut | `manage_forage` mow/cure/bale (`tools/registry-work-order-forage.ts`), `beginForageCut`/`baleForage` (`engine/forage.ts`) |
| Termination | `COVER_TERMINATION_CROP_IDS` includes `alfalfa` (`tools/registry-work-orders.ts:197`) |
| Buyer / contract | `CONTRACT_DISCOUNTED_CROPS` includes `alfalfa` (`timing-curves.ts:1062`); `premium_alfalfa` programme (`specialty-contracts.ts:979`) |

Every omission in the prompt's failure matrix (late seed, skipped/late cut, rain
on windrow, wet bale, repeated cutting) is reachable through a public path.
**Verdict: pass (source-verified).**
