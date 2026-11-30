# Verification — Field verification inspector (re-run 2026-11-28)

## Method

Source-first audit of current `src/` (HEAD) and current `lat.md/`. Design docs were read first for intent; every claimed gap was then re-derived from the current owner of each symbol (split/moved symbols were traced to their live owner). No `bun test`, no full check chain, no live model provider and no fixed-seed public-dispatcher probe were run.

**Persona parameters:** seed `rerun3-verify-20261128` (recorded, not executed), current default ruleset/calibrated tables, opening scenario with completed field work and agent-filed operations-log evidence, horizon 365 days (yearIndex 0), eight check kinds exercised with a clean-audit attempt. No dispatcher probe authorized.

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Verification matrix

| Claim probed | Current source anchor | Result | Evidence |
|---|---|---|---|
| verify_field + verify_ecosystem_credits provider-visible once | tools/registry/scheduler.ts:558; VERIFY_CHECK_KINDS | Confirmed | source-verified |
| Eight check kinds admitted | foundation-seams.ts:60; scheduler.ts:571-579 | Confirmed | source-verified |
| Effect data compared to bounds | verification.ts#evaluateVerificationCheck:253 | Confirmed | source-verified |
| VERIFY_MIN_CONDITION/DIG_MIN_SKILL/BIN moisture gates | verification.ts:89,91,109,278,322,432 | Confirmed | source-verified |
| Clean credit gated on all-pass + rework | verification.ts:808-852 | Confirmed — H-1 resolved | source-verified |
| Ecosystem credit needs operations-log evidence | verification.ts:737-748 | Confirmed | source-verified |
| Capacity/qualification on verify order | scheduler.ts:773-798 | Bypassed — M-1 | source-verified |
| Docs enumerate eight kinds | lat.md/compliance-trade.md:55 | Six — L-2 | source-verified |
| Dispatcher path success | none | Not re-probed | runtime not probed |

## Verdict reconciliation

**Verdict: Partially functional.** Eight check kinds, effect-data comparisons, rework and the clean-audit credit are live and durable; `verify_field` bypasses capacity with a STANDALONE-AUDIT work order, and the docs undercount the check kinds.

Credit vs rework effort is not proven by a single seed; no fixed-seed dispatcher probe was authorized.

## Not-reproduced / resolved findings

H-1: Clean-audit credit let a later PASS supersede an ISSUE — FIXED

## Runtime status

**Not re-probed.** No dispatcher run was authorized; source-derived arithmetic is used only where it proves an impossibility, never to claim runtime success. Any committed artifact cited in a stage doc is dated evidence, not proof of today's behavior.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/verification.ts#verificationFieldsFor`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — `verify_field` bypasses capacity with a `STANDALONE-AUDIT` work order; docs undercount check kinds.
