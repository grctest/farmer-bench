# Stage 9 — Pollination contracts and crop sensitivity

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No finding (verified current).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `pollinationFactor` + `effectiveHives` read persisted colonies/health/bloom | `engine/bees.ts:574/:667` | source-verified |
| Sensitivities pumpkin 1, canola/sunflower/potato/alfalfa 0.5, soybean 0.25 | `catalog` / `engine/bees.ts` | source-verified |
| Spraying own bloom kills colonies and breaches contracts | `engine/bees.ts`, `engine/apiary-quality.ts:913` (`beekeeperFallout`) | source-verified |
| Mowing strips in 45-day regrowth causes starvation (stage 3) | `engine/bees.ts:608`, `apiary-quality.ts` | source-verified |

## Full trace

- **Public tool/schema:** pollination offer/contract tools; crop spray/mow tools (cross-system seam).
- **Registration/availability:** contracts require colonies + bloom; spray/mow tools gated by crop state.
- **Handler:** `pollinationFactor` (`:574`) and `effectiveHives` (`:667`) compute service from persisted colonies; `beekeeperFallout` (`apiary-quality.ts:913`) applies spray harm.
- **Engine mutation:** crop yield changes by sensitivity; colony deaths/breach penalties persist.
- **Scheduler/Night:** yield effect at crop settlement; colony effect nightly (`runTick`).
- **Persisted state/invariants:** contract/breach state; `assertApiaryContracts`.
- **Observation/alert:** pollination overlap disclosures in `buildObservation`.
- **Ledger/NAV:** fee at calibrated band; breach penalty posts once.
- **Exact symbols:** `pollinationFactor` `bees.ts:574`; `effectiveHives` `:667`; `beekeeperFallout` `apiary-quality.ts:913`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Service reaches crop yield by sensitivity (pass). Spraying own bloom kills colonies and breaches contract (pass at source). Mowed-strip starvation reaches colony health (pass). No advertised-capability-dead finding here.
