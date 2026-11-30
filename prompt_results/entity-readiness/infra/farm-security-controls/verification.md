# Verification — farm security controls

**Method / labels.** Direct reads of current `src/farmbench/` and the designated `lat.md/` docs on 2026-11-28. Prior packs are **historical/committed-artifact**, not current evidence. No dispatcher probe, `bun test`, check chain or live provider (no authorization): nothing is **runtime-probed**. All active findings are **source-verified**.

| Step | Current symbol | Evidence |
|---|---|---|
| Catalog | `farm-security.ts#SECURITY_CONTROLS` | source-verified |
| Install | `farm-security.ts#installSecurityControl` | source-verified |
| Patrol/alarm/investigate | `farm-security.ts#runSecurityPatrol / #raiseSecurityAlarm / #investigateSecurityAlarm` | source-verified |
| Authority | `farm-security.ts#theftDeterrenceFactor` | source-verified |
| Theft settlement | `finance/transfers-night.ts#theftNight` | source-verified |
| Tools | `tools/registry/farm-security.ts#farmSecurityToolEntries` | source-verified |
| Status | `farm-security.ts#securityStatusView` | source-verified |

| Stage | Verdict | Findings |
|---|---|---|
| stage-1-catalog-identity | Functional | none |
| stage-2-install | Partial (duplicate not rejected) | ['F-S1'] |
| stage-3-patrol-and-alarm | Functional | none |
| stage-4-deterrence | Functional (live authority) | none |
| stage-5-settlement | Functional (economic not probed) | ['F-S2'] |

**Guard checks.** Caller control id rejected via `Object.hasOwn`; site validated; cash checked before posting; factor clamped [0.05,1]; investigation rejects `ALREADY_CONTAINED`; duplicate install NOT rejected (F-S1).

**Limitation.** Source reads prove defects, reachability gaps and arithmetic impossibilities; they cannot prove a `invokeTool` path succeeds, that a 365-day run reaches terminal state without harness faults, or that the entity is profitable. Those claims stay **Not verifiable** until an authorized fixed-seed dispatcher probe is run.

## Renewal verification

Renewal date 2026-11-30. Verified by direct `grep`/read of current `src/farmbench/**` for the exact symbols cited in the prompt "Current implementation notes (post-remediation)" and in the stage renewal paragraphs; the `lat.md/` implementation map was used only for orientation. No live model provider, dispatcher probe, `bun test`, check chain or full test suite was run, so nothing here is runtime-probed. Prior artifacts remain labelled committed-artifact/historical.

Exact source reads used (direct `src/farmbench/**` reads, this renewal): `farm-security.ts#SECURITY_CONTROLS`, `isSecurityControlId`, `farm-security.ts#installSecurityControl (uniqueNoticeId; duplicate still accepted)`, `tools/registry/farm-security.ts`, `farm-security.ts#runSecurityPatrol / #raiseSecurityAlarm / #investigateSecurityAlarm`, `farm-security.ts#theftDeterrenceFactor`, `finance/transfers-night.ts#theftNight`, `scoring.ts#computeNav (no fixed-seed margin)`.
