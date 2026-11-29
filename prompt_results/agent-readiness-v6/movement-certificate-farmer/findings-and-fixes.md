# Findings and fixes — movement-certificate farmer (current-source re-audit)

Source-only snapshot dated 2026-11-29, re-derived from current `src/` (HEAD `b170effb`). No test, probe, CLI or provider was run. Every prior claim was re-checked against current source.

## Still open

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| MV-01 | Medium | 1,7 | Two equal-valued movement caps: `MOVEMENT_RECORD_CAP=256` in `livestock-cohorts.ts:69` has no caller, while `HERD_MOVEMENT_CAP=256` in `livestock-movements.ts:39` is live in append/page | `engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP:69` (sole declaration); `engine/livestock-movements.ts#HERD_MOVEMENT_CAP:39` (callers `:147,:160,:467`) (source-verified) | Delete or re-export the live constant so one authority owns the cap | Observation reports the same 256 cap as the writer | Changing the live cap updates every reader; the legacy constant no longer drifts |
| MV-02 | Medium | 5 | No public verification action samples movement records; `evaluateVerificationCheck` is only reached by scheduler work-order verification, while chain-audit evidence is trusted as a stored flag | `engine/verification.ts#evaluateVerificationCheck:253` (sole tool caller `tools/registry/scheduler.ts:738`); `chainAuditReport` consumers `community.ts:334`, `verification.ts:800`, `conduct.ts:350`, `foundation.ts:904` (source-verified) | Add a verification check kind that samples `herd.movements` against `chainAuditReport` evidence and feed it into conduct scoring | A forged/mismatched audit flag fails verification | Correct movement evidence passes verification |
| MV-04 | Low | 7 | No documented-move/legal-sale counterfactual | `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (no movement lens among 120) (committed-artifact) | Publish a fixed-seed compliance lens with a reviewed floor | Documented moves show a positive legal-sale NAV delta | Unreported/standstill-evading moves show fines and blocked sales |

Severity tally: Medium 2, Low 1 (Critical 0, High 0).

## Now fixed / refuted in current source (historical)

- Prior MV-03 "caller clear flags and `certificateId` ignored in two separate modules": **resolved** — one exported `IGNORED_MOVEMENT_CLEAR_FLAGS` (`livestock-movements.ts:68`) feeds a single `ignoredMovementArgs` (`:81`), and the follow-up handler explicitly ignores `certificateId` (`registry-livestock-followups.ts:149-150`) (source-verified).
- Prior "rollover erases the earliest purchase row/certificate": **refuted** — `appendHerdMovement` retains the earliest rows when slicing to `HERD_MOVEMENT_CAP` (`livestock-movements.ts:147,160`) (source-verified).
- Prompt concern about `get_chain_audit` availability: **resolved** — registered/projected at `foundation.ts:144,903-904`, though it does not itself sample movement records (MV-02).
