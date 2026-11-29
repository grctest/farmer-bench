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
