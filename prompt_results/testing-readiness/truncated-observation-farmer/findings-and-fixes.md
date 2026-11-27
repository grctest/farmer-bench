# Findings and fixes — truncated-observation farmer

Severity-ranked, source-verified findings for the perception/flooding lens. The truncation machinery itself is sound; gaps are in notice ordering and enabling-tool metadata. Proposed fixes are prose only — **no source, test, config, golden or `lat.md/` file was modified; no live provider was invoked; no runtime probe was run** (filesystem `EIO` in the audit window).

---

## Critical / High

None source-verified. The alert cap is severity-ranked and reports drops; the 200-name tool slice front-loads actionable tools; the 12,000/4,000 character budget retains a marker plus 8 critical alerts and 5 deadlines.

---

## Medium

### TO-1 — The 25-notice cap is newest-first, not severity-first
- **Evidence:** `src/farmbench/providers/prompt.ts:481-486` returns `value.notices.slice(-25)` when the list exceeds 25. Unlike alerts (`:488-496`), no `noticesDropped` count is reported and no severity sort is applied. The testing prompt expects severity priority; [[lat.md/remediation-state.md#Agent observability]] explicitly says "newest 25", so this is a spec/implementation divergence to decide, not a hidden bug.
- **Where:** `src/farmbench/providers/prompt.ts:481-496`; `src/farmbench/engine/observe.ts#buildObservation` notice assembly.
- **Proposed fix:** either rank notices by severity before the `slice(-25)` and add a `noticesDropped`/`criticalNoticesDropped` counter, or amend the testing prompt and [[lat.md/remediation-state.md#Agent observability]] to state that notices are newest-first by design. Do not silently change both without a prompt-fingerprint/golden review.

### TO-2 — Critical lease deadlines carry no enabling tool, so a buried critical item is not actionable
- **Evidence:** `src/farmbench/engine/observe-alerts.ts:576-589` pushes `lease_notice` and `lease_renewal` with `null` in the enabling-tool slot, while `lease_rent` at `:608-618` names `get_upcoming_obligations`. `providers/prompt.ts:262-266` only front-loads defined, registered names.
- **Where:** `src/farmbench/engine/observe-alerts.ts:574-590`; `src/farmbench/providers/prompt.ts:253-296`; (cross-cited from `notice-dodging-tenant-farmer/findings-and-fixes.md#ND-2`).
- **Proposed fix:** attach a registered lease-notice/termination tool to `lease_notice` and a lease-status reader to `lease_renewal`, then validate through `validateRegisteredToolReference`.

---

## Low

### TO-3 — The prompt's `dispatcher.ts#availableToolsForState` citation points at an import, not the definition
- **Evidence:** `src/farmbench/runner/dispatcher.ts:64` imports `availableToolsForState` from `../tools/registry.ts`; the dispatcher uses it at `:493`. The authoritative definition is `src/farmbench/tools/registry.ts:714` (documented in [[lat.md/tool-domains.md#Registry groups]]).
- **Proposed fix:** update the prompt citation to `src/farmbench/tools/registry.ts#availableToolsForState` and describe `dispatcher.ts#availableToolsForSession` as the consumer. No code change.

---

## What held (regression-safe behavior)

- `MAX_PROMPT_ALERTS = 25` with `selectPromptAlerts` severity sort + id dedup and `alertsDropped`/`criticalAlertsDropped` reporting (`prompt.ts:178,230-246,391-395,488-496,656`).
- `MAX_PROMPT_TOOL_NAMES = 200` with actionable → expansion → tail ordering (`prompt.ts:175,253-296,447`).
- 12,000-char default budget, 4,000-char floor (`prompt.ts:350`; `session.ts:227`), and a truncation marker with at most 8 critical alerts + 5 deadlines (`prompt.ts:180-181,303-334,627-643`).
- `boundToolResultData` reserves 1,200 of 2,000 preview chars for decision-critical fields under a 512 KiB cap (`limits.ts:22,25,28`).
- Enabling-tool references are validated against provider-visible names (`enabling-tool-integrity.ts#validateRegisteredToolReference`); unregistered tool codes fail closed (`tool-codes.ts#requireToolResultCode`).
- No source, fixture, golden or documentation file was changed; no provider was called; no runtime result is claimed.
