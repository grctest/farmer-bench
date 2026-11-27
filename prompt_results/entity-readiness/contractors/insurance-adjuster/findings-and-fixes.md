# Findings and fixes — Insurance adjuster (claim relationship)

All findings below are **source-verified** against the current `src/` tree;
arithmetic implications are labeled **source-derived**. No runtime success is
claimed, and no dispatcher probe was executed. Severity: Critical (core-loop
blocker/state corruption/harness crash/money mint), High (advertised capability
dead/materially misleading/economically exploitable/major compliance gap),
Medium (partial mechanic/hidden state/material agent friction), Low (localized
schema/document/helper drift).

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 1 | No named adjuster person exists; the service descriptor is not a provider identity |
| M-1 | Medium | 4 | Prompt's `CLAIM_LATE` status code is emitted as `INSURANCE_CLAIM_LATE` on the notice |
| M-2 | Medium | 4 | 60-day appeal window is anchored on the denial notice day, not the reported loss day |

## H-1 — No named adjuster person exists; the service descriptor is not a provider identity (High)

**Evidence (source-verified).** `src/farmbench/engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE` is a static descriptor with id `farmbench:insurance-adjuster`, `standingNeutral: true` and an `expectedTools` list (lines 64-81). No catalog row or named person exists, and the descriptor is only published by `get_insurance_status` (`tools/registry/observe.ts:1198`). An agent cannot address a specific adjuster counterparty or see case ownership.

**Fix (exact file/symbol).** Add a named adjuster identity to the insurance catalog (or to `COUNTERPARTY`) with contact id, service area and response band, load it through `src/farmbench/catalog/loader.ts#loadCatalogBundle`, and attach it to claim notices/appeals; alternatively relabel the descriptor in `lat.md/providers.md` as an internal service, not a provider.

**Positive regression scenario.** A filed claim names a discoverable adjuster/case id, and `get_insurance_status` reports that identity with the claim's hold and appeal deadline.

**Negative regression scenario.** A caller-supplied adjuster name cannot override the state-derived identity or move an indemnity.

## M-1 — Prompt's `CLAIM_LATE` status code is emitted as `INSURANCE_CLAIM_LATE` on the notice (Medium)

**Evidence (source-verified).** `src/farmbench/tools/registry/insurance.ts#report_crop_loss` returns tool code `CLAIM_LATE` (line 434) but writes notice code `INSURANCE_CLAIM_LATE` (line 426) and `INSURANCE_CLAIM_FILED` on a timely report (line 425). `INSURANCE_CLAIM_BLOCKED` is a denial/block reason elsewhere (`observe-alerts.ts:2291`). All three strings are registered in `src/farmbench/tools/tool-codes.ts` (lines 268-272), so this is label drift rather than a missing code.

**Fix (exact file/symbol).** Standardize on one published code: either emit notice code `CLAIM_LATE` to match the tool result and prompt, or update the prompt and `lat.md/information-programs.md#Insurance` to cite `INSURANCE_CLAIM_LATE`; keep both codes registered in `tool-codes.ts` during the transition.

**Positive regression scenario.** Observation shows the same late-notice code the tool returns, with enabling tool `appeal_insurance_denial`.

**Negative regression scenario.** A timely claim still emits `INSURANCE_CLAIM_FILED` and no late code.

## M-2 — 60-day appeal window is anchored on the denial notice day, not the reported loss day (Medium)

**Evidence (source-verified).** `src/farmbench/tools/registry/insurance.ts#appeal_insurance_denial` calls `insuranceAppealDecision` with `lossDay: denial.yearIndex * 365 + denial.day` (line 639), where `denial.day` is the denial notice's day; the engine function itself expects a loss day and computes `deadlineDay = lossDay + windowDays` (`insurance-engine.ts:418-419`). A denial issued late in the season therefore shifts the evidence deadline forward relative to the actual covered-loss day.

**Fix (exact file/symbol).** Persist `claimLossDay` on the denial notice (`insurance-engine.ts#claimDenialNotice`) and pass that absolute day into `insuranceAppealDecision`; keep the denial day for identity and audit only.

**Positive regression scenario.** An appeal filed 61 days after the real loss but soon after a late denial returns reason `late`; one filed 59 days after the loss with complete evidence returns `accepted`.

**Negative regression scenario.** A denial issued near day 365 cannot extend the evidence window into the next run year.

## Absent or stale symbols noted

- `INSURANCE_ADJUSTER_SERVICE`, `CROP_CLAIM_NOTICE_DAYS`, `CROP_ADJUSTER_HOLD_DAYS`, `PREVENTED_PLANTING_EVENT_IDS`, `reportCropLossNotice`, `insuranceAppealDecision` and `cropClaimReadiness` all exist in `src/farmbench/engine/insurance-engine.ts`.
- `CLAIM_LATE` is registered in `tool-codes.ts` and emitted as a tool result; the notice code uses the `INSURANCE_` prefix (M-1).
- `src/farmbench/engine/quote.ts` is unrelated to this entity; no residue-lab or dealer symbol is missing here.
