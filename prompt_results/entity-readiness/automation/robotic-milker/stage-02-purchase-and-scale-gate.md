# Stage 2 — Purchase and scale gate

**Verdict: Fully functional.** Same gated purchase path as the feeder, with dairy-head scale. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `buyAutomationAsset` rejects scale/cap/cash/duplicate | `src/farmbench/engine/automation-assets.ts:142-170` | source-verified |
| `scaleForAsset` filters to `targetSpeciesIds=['dairy_cow']` | `automation-assets.ts:111-133`; `automation-profiles.ts:88` | source-verified |
| Mint `AUTO-ASSET-<n>`, single equipment/cash posting | `automation-assets.ts:172`, `:179-195` | source-verified |
| `installGenerator` only for generator kind | `automation-assets.ts:211-218` | source-verified |

## Full trace

- **Public tool / exact schema.** `buy_automation(kind='robotic_milker', linkedId?)`.
- **Handler.** A beef herd cannot satisfy the 40-head gate because `scaleForAsset` filters to dairy head; all checks precede ledger.
- **Night caller.** None for purchase.
- **State + invariants.** Fleet cap and asset id bound.
- **Observation / alert.** Status tool reflects new asset.
- **Ledger / NAV.** 18,000,000¢ debited once to equipment.
- **Exact source symbols.** `buyAutomationAsset` `automation-assets.ts:142`; `scaleForAsset` `:111`; `buy_automation` tool `operations.ts:848`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Failed purchase posts nothing. Pass.
- Scale uses persisted dairy head, not caller label. Pass.
