# Stage 11 — Failure modes and recovery (`generator_auto_transfer`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| scale-not-met / cap / funds rejections are specific and non-destructive | automation-assets.ts#buyAutomationAsset | source-verified | pass |
| duplicate purchase refused | automation-assets.ts#buyAutomationAsset duplicate guard | source-verified | pass |
| advisory / no power / worn-out paths are specific | automation.ts#runNightAutomations | source-verified | pass |
| no money mint on rejection | engine handlers return original state on failure | source-verified | pass |

## Complete trace

- **Purchase failures:** `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `ALREADY_INSTALLED` all return the input state unchanged; the tool adds `UNKNOWN_PRODUCT` and `PRECONDITION_FAILED` with a reason. [source-verified]
- **Night failures:** `no_execution_seam` + advisory, `power_unavailable`, `no_enabled_rule`, `asset_already_executed_tonight`, `power_unavailable` with named enabling tools; no effect mutation on these paths. [source-verified]
- **Worn out:** `assetForRule` filters condition <= 0 and the alert offers an enabling tool (but names the wrong one — finding A-F2). [source-verified]
- **Idempotency:** duplicate purchase is stopped before any ledger post; a second execution of the same asset in one night is stopped by `wornAssets`. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
