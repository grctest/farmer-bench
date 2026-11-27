# Stage 9 — Pollination contracts and crop sensitivity

**Verdict: Mostly functional.** Pollination factor, effective hives, sensitivities and contract liability are live. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Sensitivities: pumpkin 1, canola/sunflower/potato/alfalfa 0.5, soybean 0.25 | `src/farmbench/engine/bees.ts:509-521` | source-verified |
| `pollinationFactor` from effective hives, acres, forage | `bees.ts:574-599` | source-verified |
| `effectiveHives` from colony health/population/placement | `bees.ts:667-681` | source-verified |
| Contract settlement/bloom-overlap/spray breach | `bees.ts:635-651`, `:1467`, `registry-apiary-contracts.ts` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_bees action=contract/list/accept`, `manage_bees action=forage`; no caller pollination-factor label.
- **Handler / engine mutation.** `pollinationFactor` adjusts crop yield at flowering/harvest; `activePollinationContractColonyIds` selects committed colonies; spraying a bloom-sensitive crop marks breach (`contractBloomSpray`, `apiary-gates.ts`).
- **Night caller.** Crop flowering/harvest seams consume the factor.
- **State + invariants.** Contracts with `bloomOverlapDays`, `settlementCents`, `pollinationDelivered`; `assertApiaryContracts` (`invariants-livestock.ts:514`, called by `invariants.ts:140`) validates.
- **Observation / alert.** Bloom spray/apiary conflict surfaced (`bloomSprayHiveRisk`, `bees.ts:549-559`).
- **Ledger / NAV.** Contract fees and breach penalties post through ledger.
- **Exact source symbols.** `pollinationFactor` `bees.ts:574`; `effectiveHives` `:667`; `pollinationSensitivity` `:539`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Pollination service reaches crop yield and contract liability (not advisory-only) at source.
- HB-02: `assertApiaryContracts` owner is `invariants-livestock.ts`, re-exported/called from `invariants.ts` — Low citation drift, not a functional gap.
