# Stage 3 — Ration and nutrition (no species ration)

**Verdict: Mostly functional.** Feeding a species with no ration entry fails safe; feed/manure mass balance is catalog-driven. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| No `SPECIES_RATIONS.guardian_dog`; cattle-grain feed, 0.5 kg/day, 4 L water | `src/farmbench/engine/livestock-ration.ts:57-94`; `animals.json:137`, `:140-141` | source-verified |
| Unknown species ration returns complete, multiplier 1 (no crash/starvation) | `livestock-ration.ts:200-209` | source-verified |
| Manure 0.5 kg/day | `animals.json:143` | source-verified |

## Full trace

- **Public tool / exact schema.** Generic feed/water husbandry tasks; no guardian-specific ration table required.
- **Handler / engine mutation.** `evaluateRation('guardian_dog', …)` returns neutral completeness, so the herd is neither minted feed nor silently starved by the ration grader.
- **Night caller.** Tick feed/water reserves from catalog per-head rates.
- **State + invariants.** `feedReserveKg`, `waterReserveL`, `manureKg` bounded non-negative.
- **Observation / alert.** Feed/water cover published in ration status.
- **Ledger / NAV.** Feed cost posts from inventory value; no free feed minted.
- **Exact source symbols.** `SPECIES_RATIONS` `livestock-ration.ts:57`; `HERD_MIN_CAPACITY_CAPS` `registry-livestock-sales.ts:1332` (no guardian min → default 1).
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Underfeeding/water deprivation degrade health via generic reserve/care seams (not a guardian-specific curve) — GD-04 (Low, no dedicated working-dog health model).
- Feed→manure mass balance uses catalog 0.5 kg/day. Pass.
