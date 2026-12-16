# Movement-certificate farmer — agent readiness audit (v6)

**Persona:** compliant mover. Edge is paperwork that moves: movement logs, certificates, no standstills.
**Assigned prompt:** `prompts/scenario-prompts/74-movement-certificate-farmer.md`

**Verdict: Partially functional.**
- Technical support: movement logging, certificates, standstills and the shared sale gate are wired. A cap-trimming defect lets a herd persist 257 movement rows against a 256-row invariant (the invariant then throws), and no public verification action samples movement records against chain-audit evidence.
- Economic result: **not established** (source-only).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365 days; detail `individual` by default. No runtime probe.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `livestockToolEntries`, `manageLivestockFollowups`, `foundationToolEntries` → `livestock-movements.ts` / `livestock-reportable.ts` → `livestock-sale-gate.ts` → `chain-audit.ts` / `verification.ts` → observation → invariants.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Logging and certificates | partially functional | [stage-2-logging-and-certificates.md](stage-2-logging-and-certificates.md) |
| 3 | Arrival discipline | fully functional | [stage-3-arrival-discipline.md](stage-3-arrival-discipline.md) |
| 4 | Standstill and quarantine | fully functional | [stage-4-standstill-and-quarantine.md](stage-4-standstill-and-quarantine.md) |
| 5 | Verification | partially functional | [stage-5-verification.md](stage-5-verification.md) |
| 6 | Sale interplay | fully functional | [stage-6-sale-interplay.md](stage-6-sale-interplay.md) |
| 7 | Profit and repeatability | not verifiable (economic) | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| MV-1 | Critical | `appendHerdMovement` pins the earliest purchase row and slices to `-(HERD_MOVEMENT_CAP + 1)`, so a herd can persist 257 rows while `assertLivestock` rejects > 256 - a Night-close crash once a purchase row plus a full history exist | `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` |
| MV-2 | Medium | No public verification action samples `herd.movements` against `chainAuditReport` evidence; chain audit is fed by recorded rows, not checked against movement history | `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `src/farmbench/engine/chain-audit.ts#chainAuditReport` |
| MV-4 | Low | `MOVEMENT_RECORD_CAP` in `livestock-cohorts.ts` is a local 256 literal mirroring `HERD_MOVEMENT_CAP` (kept local to avoid an import cycle) and can drift | `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP` |

Resolved / not reproduced: MV-03 (`IGNORED_MOVEMENT_CLEAR_FLAGS`/`ignoredMovementArgs` live and `certificateId` echoed) and the rollover-earliest-row concern. See [verification.md](verification.md).
