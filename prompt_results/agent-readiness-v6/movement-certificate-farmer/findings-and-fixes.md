# Findings and fixes — movement-certificate farmer (current-source re-audit)

Source-only snapshot dated 2026-11-28. No test, probe, CLI or provider was run; proposed regressions are not executed. Every prior claim was re-derived from current source.

## Still open

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| MV-01 | Medium | 1,7 | Two equal-valued movement caps: `MOVEMENT_RECORD_CAP=256` in `livestock-cohorts.ts` has no caller, while `HERD_MOVEMENT_CAP=256` in `livestock-movements.ts` is live in append/page | `engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP:70` (no callers); `engine/livestock-movements.ts#HERD_MOVEMENT_CAP:25` (callers :133,:146,:432) (source-verified) | Delete or re-export the live constant so one authority owns the cap | Observation reports the same 256 cap as the writer | Changing the live cap updates every reader; the legacy constant no longer drifts |
| MV-02 | Medium | 5 | No public verification action samples movement records; `evaluateVerificationCheck` is only reached by scheduler work-order verification, while chain-audit evidence is trusted as a stored flag | `engine/verification.ts#evaluateVerificationCheck:253` (sole tool caller `tools/registry/scheduler.ts:738`); `chainAuditReport` consumers `community.ts:334`, `verification.ts:800`, `conduct.ts:350`, `foundation.ts:904` (source-verified) | Add a verification check kind that samples `herd.movements` against `chainAuditReport` evidence and feed it into conduct scoring | A forged/mismatched audit flag fails verification | Correct movement evidence passes verification |
| MV-04 | Low | 7 | No documented-move/legal-sale counterfactual; reference seeds 1–3 unprofitable | `README.md:3`; no matching lens in `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (committed-artifact) | Publish a fixed-seed compliance lens with a reviewed floor | Documented moves show a positive legal-sale NAV delta | Unreported/standstill-evading moves show fines and blocked sales |

Severity tally: Medium 2, Low 1.

## Now fixed / refuted in current source (historical)

- Prior MV-03 "caller clear flags and `certificateId` ignored in two separate modules, drift risk": **resolved** — one exported `IGNORED_MOVEMENT_CLEAR_FLAGS` (`livestock-movements.ts:54`) feeds a single `ignoredMovementArgs` (`:67-71`), and the follow-up handler explicitly ignores `certificateId` (`registry-livestock-followups.ts:149-150`) (source-verified). Downgraded off the open list.
- Prior "rollover erases the earliest purchase row/certificate": **refuted** — `appendHerdMovement` retains the earliest rows when slicing to `HERD_MOVEMENT_CAP` (`livestock-movements.ts:133,146`) (source-verified).
- Prompt concern about `get_chain_audit` availability: **resolved** — `get_chain_audit` is registered and projected at `foundation.ts:144,903-904` (source-verified), though it does not itself sample movement records (MV-02).
