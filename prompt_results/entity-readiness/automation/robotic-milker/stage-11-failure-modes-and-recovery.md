# Stage 11 — Failure modes and recovery

**Verdict: Mostly functional.** All rejections specific/non-destructive; no-op milker keeps condition. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Purchase rejections | `src/farmbench/engine/automation-assets.ts:149-170` | source-verified |
| Unbound rule → advisory, no state | `src/farmbench/engine/automation.ts:529-543` | source-verified |
| No power → `power_unavailable` | `automation.ts:545-560` | source-verified |
| No dairy herd → no notes, no wear | `automation-effects.ts:220-225`; `automation.ts:132-138` | source-verified |

## Full trace

- **Public tool / exact schema.** Buy/service/set tools return coded failures before mutation.
- **Handler.** `autoMilking` returns `{state, notes:[]}` when no dairy herd; `executeAutomationAsset` sees no work and skips wear.
- **Night caller.** `runNightAutomations`.
- **State + invariants.** No mint on failure.
- **Observation / alert.** Specific notices with enabling tools.
- **Ledger / NAV.** No posting on rejection.
- **Exact source symbols.** `buyAutomationAsset` `automation-assets.ts:142`; `autoMilking` `automation-effects.ts:215`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- RM-03 caveat: execution log can mark a no-op as applied, though state/cash unchanged.
- Duplicate purchase rejected by `ALREADY_INSTALLED` before ledger. Pass.
