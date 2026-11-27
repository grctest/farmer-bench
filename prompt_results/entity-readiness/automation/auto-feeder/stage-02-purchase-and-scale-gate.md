# Stage 2 — Purchase and scale gate

**Verdict: Fully functional.** All four rejection codes, id mint and single posting are live. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `buyAutomationAsset` rejects `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` (+ `ALREADY_INSTALLED`) | `src/farmbench/engine/automation-assets.ts:142-170` | source-verified |
| Mint id `AUTO-ASSET-<n>` | `automation-assets.ts:172` | source-verified |
| `equipment`/`cash` posted once | `automation-assets.ts:179-195` | source-verified |
| `installGenerator` only for generator kind | `automation-assets.ts:211-218` | source-verified |
| Exposed `buy_automation` tool | `tools/registry/operations.ts:848` | source-verified |

## Full trace

- **Public tool / exact schema.** `buy_automation(kind, linkedId?)`; no caller scale or price.
- **Handler.** Checks `UNKNOWN_PRODUCT`, duplicate kind/link `ALREADY_INSTALLED`, `scaleForAsset(state,kind,linkedId) < minScale` → `SCALE_NOT_MET`, fleet cap, cash; posts balanced ledger, returns `costCents`.
- **Engine mutation.** Asset appended with `conditionPct:100`, installed date; cash recomputed from ledger.
- **Night caller.** None for purchase.
- **State + invariants.** Fleet cap enforced again by `invariants-extra.ts:322`.
- **Observation / alert.** Status tool shows installed assets.
- **Ledger / NAV.** Capital debited to equipment once.
- **Exact source symbols.** `buyAutomationAsset` `automation-assets.ts:142`; `scaleForAsset` `:111`; `buy_automation` tool `operations.ts:848`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Min 40 head computed from real herd state (`scaleForAsset`), not caller label. Pass.
- Failed purchase posts nothing (all checks precede ledger). Pass.
