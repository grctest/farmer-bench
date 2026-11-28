# Stage 2 — Purchase and scale gate

**Verdict: Fully functional.** Source-verified; runtime not re-probed. No finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `buyAutomationAsset` rejects `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` | `automation-assets.ts`, `tools/registry/operations.ts#buyAutomationAsset` | source-verified |
| Mints `AUTO-ASSET-<n>`, posts equipment/cash once | `automation-assets.ts` | source-verified |
| Min 40 dairy head from persisted state; failed purchase posts nothing | `scaleFor` `automation-assets.ts`, profile `targetSpeciesIds` | source-verified |
| `installGenerator` called where applicable | `automation-assets.ts` / `power-system.ts` | source-verified |

## Full trace

- **Public tool/schema:** `buy_automation` (kind, linkedHerdId).
- **Registration/availability:** provider-visible; requires cash + dairy scale.
- **Handler:** checks scale/cap/funds, mints id, posts ledger, optional generator.
- **Engine mutation:** asset record; cash debited once.
- **Scheduler/Night:** eligible for Night rule execution after binding.
- **Persisted state/invariants:** asset id uniqueness; `state/invariants.ts:104`.
- **Observation/alert:** purchase result + enabling tool.
- **Ledger/NAV:** single equipment/cash posting; capital in NAV once.
- **Exact symbols:** `buyAutomationAsset` `automation-assets.ts`; `scaleFor` `automation-assets.ts`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Rejection codes specific/non-destructive (pass). Dairy-head scale filter live (pass). Id/ledger once (pass). Failed purchase posts nothing (pass).
