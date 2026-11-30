# Verification — Insurance adjuster (claim relationship) (re-run 2026-11-28)

## Method

Source-first audit of current `src/` (HEAD) and current `lat.md/`. Design docs were read first for intent; every claimed gap was then re-derived from the current owner of each symbol (split/moved symbols were traced to their live owner). No `bun test`, no full check chain, no live model provider and no fixed-seed public-dispatcher probe were run.

**Persona parameters:** seed `rerun3-ins-20261128` (recorded, not executed), current default ruleset/calibrated tables, opening scenario with an active policy and a covered loss, horizon 365 days (yearIndex 0), claim reported within 72 hours and appealed within 60 days. No dispatcher probe authorized.

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Verification matrix

| Claim probed | Current source anchor | Result | Evidence |
|---|---|---|---|
| Named adjuster person | insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE:64 | Static descriptor only — H-1 | source-verified |
| Eight insurance tools provider-visible once | tools/registry/insurance.ts:66,247,459,598,730,853,930,971 | Confirmed | source-verified |
| 72-hour notice / 7-day hold / 60-day appeal | insurance-engine.ts#reportCropLossNotice:668; #insuranceAppealDecision:407 | Confirmed | source-verified |
| Four appeal outcomes | insurance-engine.ts#insuranceAppealDecision:407 | Confirmed | source-verified |
| Late code consistency | insurance.ts:425-434; tool-codes.ts:203,287 | Drift — M-1 | source-verified |
| Appeal anchored on loss day | insurance.ts:639; insurance-engine.ts:419,602 | Denial day — M-2 | source-verified |
| Indemnity/premium post once | finance/insurance-night.ts:314-324; ledger.ts:141 | Confirmed | source-verified |
| Dispatcher path success | none | Not re-probed | runtime not probed |

## Verdict reconciliation

**Verdict: Partially functional.** Enrollment, notice/hold/appeal clocks, four appeal outcomes and indemnity settlement are live; no named adjuster person exists, the late-notice code is labelled two ways, and the appeal deadline is anchored on the denial day.

Premium vs indemnity over a fixed-seed season is not proven; no fixed-seed dispatcher probe was authorized.

## Not-reproduced / resolved findings

none

## Runtime status

**Not re-probed.** No dispatcher run was authorized; source-derived arithmetic is used only where it proves an impossibility, never to claim runtime success. Any committed artifact cited in a stage doc is dated evidence, not proof of today's behavior.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`, `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — No named adjuster, dual late-notice codes, appeal deadline anchored on the denial day.
