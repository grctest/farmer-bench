# Stage 2 — Purchase and scale gate

**Verdict: Fully functional.** Source-verified; runtime not re-probed. No finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `buyAutomationAsset` rejects `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` | `engine/automation-assets.ts`, `tools/registry/operations.ts#buyAutomationAsset` | source-verified |
| Mints `AUTO-ASSET-<n>`, posts equipment/cash once | `automation-assets.ts` | source-verified |
| Min 40 head from real herd/field state; failed purchase posts nothing | `scaleFor` `automation-assets.ts`, purchase handler | source-verified |
| `installGenerator` called where applicable | `automation-assets.ts` / `power-system.ts` | source-verified |

## Full trace

- **Public tool/schema:** `buy_automation` (kind, linkedHerdId) in operations domain.
- **Registration/availability:** provider-visible; requires cash + scale.
- **Handler:** `buyAutomationAsset` checks scale (`scaleFor`), asset cap (20), funds; mints id; posts ledger; optional generator install.
- **Engine mutation:** asset record added; cash debited once.
- **Scheduler/Night:** asset becomes eligible for Night rule execution after binding.
- **Persisted state/invariants:** asset record/id uniqueness; `state/invariants.ts:104`.
- **Observation/alert:** purchase result + next enabling tool (`set_automation`, `service_automation`).
- **Ledger/NAV:** single equipment/cash posting; capital in NAV once.
- **Exact symbols:** `buyAutomationAsset` `automation-assets.ts`, tool `operations.ts`; `scaleFor` `automation-assets.ts`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Three rejection codes specific/non-destructive (pass). Id minted and ledger once (pass). Scale from persisted state (pass). Failed purchase posts nothing (pass at source).
