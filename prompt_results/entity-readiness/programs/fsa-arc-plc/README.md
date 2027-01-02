# Prompt: FSA ARC/PLC program (FarmBench individual-entity audit)

Static audit report for `prompts/plan-prompt/program-01-fsa-arc-plc.md`. Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29.

## Overall verdict

**Fully functional after the 2026-01-02 implementation pass.**

The ARC/PLC loop exists end to end and every defect the 2026-12-29 audit raised is now
closed and covered by executed regressions: the ARC benchmark price is bracketed by the
calibrated reference (and rejects a crop with no reference-yield evidence) (FA-01), the
$125,000 payment limit is one shared per-person cap across elected crops (FA-02),
`get_programs`/observation publish ARC/PLC drafts and the election deadline before
enrolment (FA-03), each eligibility reason names its own result code (FA-04), the document
closure marker is year-scoped (FA-05), the readout uses the shared spot tolerance constant
(FA-06), the FSA constants read the single calibrated rule table (FA-07), the numeric terms
are published by `get_programs` and `get_fsa_payment` (FA-08), a ledger once-key replay no
longer emits a phantom `FSA_PAYMENT` notice (FA-09), and the nightly
`PROGRAM_APPLICATION_PENDING` notice clears after document closure and dedupes per
crop-year (FA-10). No finding is blocked.

The original 2026-12-29 audit text below is retained as the historical evidence for the
findings it raised. See `findings-and-fixes.md#implementation-status-2026-01-02` for the
per-finding status, files and test evidence, and `verification.md` for the commands run.

- Technical support: source-verified live and reachable; all six tools exist once, are provider-visible and phase-reachable.
- Economic result: state-derived and regression-tested in-process (shared cap, benchmark band); no fixed-seed model-provider role-play run was executed.
- Evidence classes used: `source-verified` (current source), `committed-artifact` (existing unit tests) and `runtime-probed` (targeted bun tests and in-process probes run on 2026-01-02).

## Seed, ruleset, scenario and horizon

- Seed: `farmbench` (default `OPENING_SEED`, `src/farmbench/engine/scenario.ts`).
- Ruleset: `standard` (`configId: 'standard'`, `src/farmbench/engine/scenario.ts`).
- Opening scenario: default standard opening state — `baseAcres { corn: 20, soybean: 16, winter_wheat: 4 }`, `aph { corn: 180, soybean: 55, winter_wheat: 65 }`, cash 10,000,000¢.
- Horizon: 365-day crop year, repeated for a second season (year 0 → year 1) to exercise repeatability.
- No dispatcher probe was run; the seed/ruleset/horizon are recorded for any future probe.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md)
- [stage-2-eligibility-and-enrolment.md](stage-2-eligibility-and-enrolment.md)
- [stage-3-acreage-deadlines-and-records.md](stage-3-acreage-deadlines-and-records.md)
- [stage-4-payment-computation.md](stage-4-payment-computation.md)
- [stage-5-night-posting-and-once-only-settlement.md](stage-5-night-posting-and-once-only-settlement.md)
- [stage-6-live-path-versus-advisory.md](stage-6-live-path-versus-advisory.md)
- [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md)
- [stage-8-profit-invariants-and-repeatability.md](stage-8-profit-invariants-and-repeatability.md)

## Method

- Evidence classes: `source-verified` for all code claims unless labelled `committed-artifact` (existing test files read, never executed) or `historical` (prior report statements).
- Followed `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night/scheduler → observation → ledger/scoring → invariants.
- `bun test`, the full check chain and any live model provider were deliberately not run. `prior/` and `probes/` were not touched. No source, test, catalog, config or `lat.md/` file was modified.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 27 checked, 0 missing |
| Cited source files | 26 checked, 0 missing |
| lat.md references | 12 checked, 0 unresolved |
| Runtime probe | not performed |
| Findings | 2 High, 4 Medium, 4 Low (see findings-and-fixes.md) |
