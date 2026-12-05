# 88 — Hands-off delegator farmer audit

## Verdict

**Partially functional**

- **Technical support: Partially functional.** The delegation core loop is
  source-verified end-to-end (hire/promote → org tree → autonomy policy →
  assign/delegate → Night auto-verify-or-fail → payroll withholding →
  verify/reinstruct). Two defects keep the hands-off claim from being fully
  functional: delegated-review telemetry never reaches the rankability
  producers (H88-01, prompt D-01, still open), and the 0..1 autonomy dial has
  an effective ceiling near 0.6 for crews without manager-reviewed history
  (H88-02).
- **Economic viability: Not verifiable (source-only).** Authority checks use a
  published acreage proxy (`delegatedJobCostCents`), real field costs post in
  the scheduler, and failed-review wages are withheld, but no calibrated-vs-
  blind-trust counterfactual was run. The committed reference driver is
  unprofitable on seeds 1–3 (`README.md:3`, committed-artifact); that neither
  proves nor disproves this persona.

## Evidence basis

- Method: full prompt §§1–6; §1 `lat.md/` direct-Markdown list enumerated by
  glob (59 files, tests/cache excluded) with focus files read directly
  (`machinery-labor.md`, `scheduler.md`, `finance.md`, `finance-night.md`,
  `scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-plumbing.md`,
  `tools.md`, `navigation.md` leads); root `README.md` and `CHANGELOG.md` read.
  `lat locate` returned no sections for three sample queries, so direct reads
  were used (recorded in `verification.md`).
- Trace: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
  `invokeTool` → handler → engine → scheduler/Night → observation →
  ledger/NAV → invariants, with grep-verified callers for every named helper.
- **Runtime not re-probed.** No tests, lint, typecheck, scripts, providers, or
  shell were run (operator hard constraint). Every material claim is labelled
  **source-verified**, **source-derived arithmetic**, **committed-artifact**,
  or **historical**. Proposed regressions use seed 1 / single-ruleset /
  default opening scenario / 365-day horizon as *proposals*, not executed runs;
  source cannot prove a dispatcher path succeeds at runtime.

## Index

| Stage | Document | Gate summary |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Mostly functional; reads exist before hire, writes unlock after |
| 2 Foreman setup | `02-foreman-setup.md` | Functional |
| 3 Autonomy policy | `03-autonomy-policy.md` | Partial (H88-02 ceiling) |
| 4 Delegation | `04-delegation.md` | Functional with authority proxy caveat |
| 5 Review | `05-review.md` | Partial (H88-01 telemetry break downstream) |
| 6 Failure modes | `06-failure-modes.md` | Partial (H88-03 night-emergency kinds) |
| 7 Profit | `07-profit.md` | Not verifiable source-only |
| Rankings/fixes | `findings-and-fixes.md` | H88-01…05 with exact fixes + +/- regressions |
| Method record | `verification.md` | Symbols checked, limits, non-modification |

## Prior-note reconciliation (source-first)

- Prompt footer D-01 ("review outcomes never feed
  `verificationRankabilityConsequence`") is **confirmed at the current owners**:
  the engine produces telemetry, but `season/attempt.ts` and `validity/gates.ts`
  never pass it in. See H88-01.
- Prompt footer says `resolveNightEmergency` "still has no Night caller."
  **Source contradicts the dead-caller framing**: `labor-system.ts:785,854`
  calls it from `resolvePersistedNightEmergencies` inside
  `runNightDomainPasses`. The residual defect is narrower (only
  burst-pipe/cooler kinds trigger at Night, H88-03), so the old dead-helper
  finding is not re-reported as open.
- `get_delegation_status` is singly registered (one grep hit,
  `registry/delegation.ts:330`; duplicate names throw at
  `registry.ts:644-646`). Confirmed closed, not re-reported.
