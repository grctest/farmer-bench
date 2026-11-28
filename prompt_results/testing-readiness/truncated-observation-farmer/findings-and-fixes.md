# Findings and fixes — truncated-observation farmer (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed, `A` committed-artifact. No source, test, config, golden, prompt or `lat.md/` file changed; no live provider invoked.

## Open findings

### F-1 — MEDIUM — the 25-notice prompt cap is newest-first, not severity-first (`S`)

`providers/prompt.ts:483-489` applies `value.notices.slice(-25)` with no severity sort and no `noticesDropped` counter, unlike the alert cap. A critical notice inserted early can be dropped behind 25 lower-value notices. The observation layer partially mitigates this by keeping actionable notices first (`observe-views.ts:3024-3043`), and `lat.md/remediation-state.md#Agent observability` documents "newest 25" as the contract, so this is a prompt-vs-implementation divergence to decide.
**Fix:** either rank notices by severity before the cut and add `noticesDropped`/`criticalNoticesDropped`, or amend the testing prompt and the doc to state newest-first by design. Do not change both silently without a prompt-fingerprint/golden review.

### F-2 — LOW — `availableToolsForState` citation names an import, not the definition (`S`)

`runner/dispatcher.ts:64` imports `availableToolsForState`; the definition is `tools/registry.ts:714`. Prompt citation drift only.
**Fix:** correct the citation to `tools/registry.ts#availableToolsForState` and describe `dispatcher.ts#availableToolsForSession` as the consumer. No code change.

## Now-fixed (prior findings resolved in current source)

- **TO-2 (Medium) critical lease deadlines carried no enabling tool — FIXED.** `observe-alerts.ts:580-595` now attaches `give_lease_notice` and `get_lease_status`, both registered (`tools/registry/leases.ts:1463,1413`), and `visibleToolNames` front-loads `deadline.enablingTool` (`prompt.ts:275-277`). Verified `S`.

## Regression-safe behaviour confirmed

- `MAX_PROMPT_ALERTS = 25` with severity sort, id dedup and drop reporting `S`.
- `MAX_PROMPT_TOOL_NAMES = 200` with actionable → expansion → tail ordering `S`.
- 12,000-char default budget, 4,000-char floor, marker + 8 critical alerts + 5 deadlines `S`.
- `boundToolResultData` reserves 1,200 of 2,000 preview chars under a 512 KiB cap `S`.
- Enabling-tool references validated; unregistered codes fail closed `S`.
