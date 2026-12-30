# Prompt: FSA ARC/PLC program (FarmBench individual-entity audit)

Static audit report for `prompts/plan-prompt/program-01-fsa-arc-plc.md`. Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29.

## Overall verdict

**Partially functional.**

The ARC/PLC loop exists end to end at source level: `apply_grant` records an election, `file_acreage_report` persists a dated acreage report, `close_program_documents` records the document closure, Night (`settlementSweepsNight` → `postFsaArcPlc`) pays on day 215 with sequestration, and reads (`get_programs`, `get_fsa_payment`) share the same state authorities. It is not fully functional because two material defects survive in current source: the ARC benchmark price/yields are **caller-supplied** (`record_arc_benchmark`, FA-01), and the $125,000 payment limit is applied **per crop** rather than as a shared per-person cap (FA-02). Observation also discloses nothing about ARC/PLC before enrolment (FA-03) and eligibility rejection codes collapse to `PROGRAM_CONFLICT` (FA-04).

- Technical support: source-verified live and reachable; all six tools exist once, are provider-visible and phase-reachable.
- Economic result: source-derived; not established by a fixed-seed run. No runtime probe was performed.
- Evidence classes used: `source-verified` (current source), `committed-artifact` (existing unit tests read, not executed). No `runtime-probed` claims.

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
