# Stage 11 — Failure modes and recovery

**Verdict: Mostly functional.** All enumerated rejections are specific and non-destructive; no-op effects do not wear the asset. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Rejections: scale/cap/cash/duplicate/unknown | `automation-assets.ts:149-170` | source-verified |
| Advisory/no asset → `no_execution_seam` | `automation.ts:529-543` | source-verified |
| No power → `power_unavailable` | `automation.ts:545-560` | source-verified |
| Worn asset skipped | `automation-assets.ts:294-309`; `automation.ts:562-569` | source-verified |
| No feed → no state change, no wear | `automation-effects.ts:94-104`; `automation.ts:132-138` | source-verified |

## Full trace

- **Public tool / exact schema.** Buy/service/set tools return coded failures with no state mutation.
- **Handler.** All purchase checks precede ledger; Night no-op effects do not call `useAutomationAsset`.
- **Night caller.** `runNightAutomations`.
- **State + invariants.** No mint on failure.
- **Observation / alert.** Each failure has a notice and next tool.
- **Ledger / NAV.** No posting on rejected actions.
- **Exact source symbols.** `buyAutomationAsset` `automation-assets.ts:142`; `executeAutomationAsset` `automation.ts:117`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- AF-03 caveat: the execution *log* can mark a no-op note as applied, though state/cash are unchanged. Pass at state level, Medium at observability level.
