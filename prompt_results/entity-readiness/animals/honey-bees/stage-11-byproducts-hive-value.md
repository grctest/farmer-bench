# Stage 11 — Byproducts and hive value

**Verdict: Mostly functional.** Splits create real new colony records; no manure stream is fabricated. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `deriveSplitReady` gates population/health/withdrawal/syrup | `src/farmbench/engine/bees.ts:252-260` | source-verified |
| Split creates a new colony record | `tools/livestock/registry-livestock-bees-actions.ts` (`manageBeesSplit`), `bees.ts:236-240` | source-verified |
| No manure stream for bees | `animals.json:161` (`daily_manure_kg_per_head:0`) | source-verified |
| Non-negative/duplicate hive invariants | `src/farmbench/engine/state/invariants-livestock.ts:514` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_bees action=split` with no caller population override.
- **Handler / engine mutation.** Split divides population/syrup and appends a colony with its own id, health, mites; split gate refuses unready colonies.
- **Night caller.** Apiary night tick advances both colonies.
- **State + invariants.** Colony ids unique, capped at 30; value 25000 at acquisition only.
- **Observation / alert.** Split-ready band published.
- **Ledger / NAV.** No repeated hive-sale credit; no manure lot minted.
- **Exact source symbols.** `deriveSplitReady` `bees.ts:252`; `SPLIT_MIN_POPULATION` `:237`; `SPLIT_MIN_SYRUP_KG` `:240`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- No fabricated manure stream for bees. Pass.
- Duplicate hive ids / negative hives caught by apiary invariants. Pass.
