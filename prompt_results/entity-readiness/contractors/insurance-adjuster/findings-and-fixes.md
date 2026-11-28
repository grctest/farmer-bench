# Findings and fixes — Insurance adjuster (claim relationship)

All findings below were re-derived from current `src/` on this re-run. Evidence labels: **source-verified** (read directly from current source), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No dispatcher probe was run and no runtime success is claimed.

Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead/materially misleading/economically exploitable/major compliance gap), Medium (partial mechanic/hidden state/material agent friction), Low (localized schema/document/helper drift).

## Current findings

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 1 | No named adjuster person exists; the service descriptor is not a provider identity |
| M-1 | Medium | 4 | Prompt's CLAIM_LATE status code is emitted as INSURANCE_CLAIM_LATE on the notice |
| M-2 | Medium | 4 | 60-day appeal window is anchored on the denial notice day, not the reported loss day |

## H-1 — No named adjuster person exists; the service descriptor is not a provider identity (High)

**Evidence (source-verified).** `src/farmbench/engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE` (lines 64-81) is a static descriptor with id 'farmbench:insurance-adjuster', standingNeutral:true and an expectedTools list. No catalog row or named person exists; it is published by get_insurance_status (tools/registry/observe.ts).

**Fix (exact file/symbol).** Add a named adjuster identity to the insurance catalog (or to COUNTERPARTY) with contact id, service area and response band, load it via `catalog/loader.ts#loadCatalogBundle`, and attach it to claim notices/appeals; otherwise relabel the descriptor in lat.md/providers.md as an internal service.

**Positive regression scenario.** A filed claim names a discoverable adjuster/case id and get_insurance_status reports that identity with the claim's hold and appeal deadline.

**Negative regression scenario.** A caller-supplied adjuster name cannot override the state-derived identity or move an indemnity.

## M-1 — Prompt's CLAIM_LATE status code is emitted as INSURANCE_CLAIM_LATE on the notice (Medium)

**Evidence (source-verified).** `tools/registry/insurance.ts#report_crop_loss:425-434` writes notice code INSURANCE_CLAIM_LATE (:426) / INSURANCE_CLAIM_FILED (:425) but returns tool code CLAIM_LATE (:434). Both strings are registered in tools/tool-codes.ts, so this is label drift, not a missing code.

**Fix (exact file/symbol).** Standardize on one published code: emit notice code CLAIM_LATE to match the tool result and prompt, or update the prompt and lat.md/information-programs.md#Insurance to cite INSURANCE_CLAIM_LATE; keep both registered during transition.

**Positive regression scenario.** Observation shows the same late-notice code the tool returns, with enabling tool appeal_insurance_denial.

**Negative regression scenario.** A timely claim still emits INSURANCE_CLAIM_FILED and no late code.

## M-2 — 60-day appeal window is anchored on the denial notice day, not the reported loss day (Medium)

**Evidence (source-verified).** `tools/registry/insurance.ts#appeal_insurance_denial:639` passes `lossDay: denial.yearIndex * 365 + denial.day` (the denial notice day) into `insuranceAppealDecision`, whose deadline is `lossDay + windowDays` (`insurance-engine.ts:419`). A late denial shifts the evidence deadline forward relative to the covered-loss day.

**Fix (exact file/symbol).** Persist claimLossDay on the denial notice (`insurance-engine.ts#claimDenialNotice`) and pass that absolute day into `insuranceAppealDecision`; keep the denial day for identity/audit only.

**Positive regression scenario.** An appeal filed 61 days after the real loss but soon after a late denial returns reason 'late'; one filed 59 days after the loss with complete evidence returns 'accepted'.

**Negative regression scenario.** A denial issued near day 365 cannot extend the evidence window into the next run year.

## Now-fixed items (stale findings resolved in current source)

No stale finding was resolved: every previously reported gap remains present in the current source and is carried forward above.
