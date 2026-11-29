# Findings and fixes — Insurance adjuster (claim relationship) (re-run 2026-11-28)

**Verdict: Partially functional.** Enrollment, notice/hold/appeal clocks, four appeal outcomes and indemnity settlement are live; no named adjuster person exists, the late-notice code is labelled two ways, and the appeal deadline is anchored on the denial day.

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Severity: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

| ID | Severity | Status | Finding |
|---|---|---|---|
| H-1 | High | OPEN | No named adjuster person exists; the service descriptor is not a provider identity |
| M-1 | Medium | OPEN | Prompt’s CLAIM_LATE code is emitted as INSURANCE_CLAIM_LATE on the notice |
| M-2 | Medium | OPEN | 60-day appeal window is anchored on the denial day, not the reported loss day |

## Findings in detail

### H-1 — No named adjuster person exists; the service descriptor is not a provider identity (High, OPEN)

**Evidence (source-verified).** `engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE:64-81` is a static descriptor with id `farmbench:insurance-adjuster`, `standingNeutral:true` and an expectedTools list. No catalog row or named person exists; it is published by `tools/registry/observe.ts#get_insurance_status`.

**Fix (exact file/symbol).** Add a named adjuster identity to the insurance catalog or `COUNTERPARTY` with contact id, service area and response band, loaded via `catalog/loader.ts#loadCatalogBundle`, or relabel the descriptor in `lat.md/providers.md` as an internal service.

**Positive regression scenario.** A filed claim names a discoverable adjuster/case id with hold and appeal deadline.

**Negative regression scenario.** A caller-supplied adjuster name cannot override state-derived identity or move an indemnity.

### M-1 — Prompt’s CLAIM_LATE code is emitted as INSURANCE_CLAIM_LATE on the notice (Medium, OPEN)

**Evidence (source-verified).** `tools/registry/insurance.ts#report_crop_loss:425-434` writes notice code `INSURANCE_CLAIM_LATE`/`INSURANCE_CLAIM_FILED` (`:425-426`) but returns tool code `CLAIM_LATE` (`:434`). Both strings are registered in `tools/tool-codes.ts:203,287` — label drift, not a missing code.

**Fix (exact file/symbol).** Standardize on one published code in `report_crop_loss` and the prompt/`lat.md/information-programs.md#Insurance`, keeping both registered during transition.

**Positive regression scenario.** Observation shows the same late-notice code the tool returns, with `appeal_insurance_denial`.

**Negative regression scenario.** A timely claim still emits `INSURANCE_CLAIM_FILED` and no late code.

### M-2 — 60-day appeal window is anchored on the denial day, not the reported loss day (Medium, OPEN)

**Evidence (source-verified).** `tools/registry/insurance.ts#appeal_insurance_denial:639` passes `lossDay: denial.yearIndex*365 + denial.day` into `insuranceAppealDecision`, whose deadline is `lossDay + windowDays` (`insurance-engine.ts:419`). The denial notice now persists `claimLossDay` (`insurance-engine.ts:602`) but the appeal path does not use it.

**Fix (exact file/symbol).** Persist/consume `claimLossDay` from `claimDenialNotice` and pass that absolute day into `insuranceAppealDecision`; keep the denial day for audit only.

**Positive regression scenario.** An appeal 61 days after the real loss but soon after a late denial returns `late`; one 59 days after the loss with complete evidence returns `accepted`.

**Negative regression scenario.** A denial near day 365 cannot extend the evidence window into the next run year.

## Now-fixed items (claimed gaps that no longer reproduce)

No stale finding was resolved: every previously reported gap still reproduces in the current source and is carried forward above.
