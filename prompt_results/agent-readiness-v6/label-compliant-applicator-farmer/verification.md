# Verification — the label-compliant applicator farmer

## Audit parameters

- **Seed:** 1 (recorded example seed; no probe executed). Committed reference baseline covers seeds 1–3.
- **Ruleset:** standard (default); `realism_v1` opt-in where a stage names it.
- **Opening scenario:** canonical `survivalist-year` opening state via `buildStartingState` (4 phases M/A/E/N; 365 days / 1,460 ticks per year).
- **Horizon:** 365 days / one crop year, terminal phase N.
- **Runtime probe:** none. No `bun test`, no full check chain, no live model provider, no fixed-seed dispatcher probe. All behavioral claims are **source-verified**; committed reference figures are **committed-artifact**; prior audit claims are **historical** leads only.

## Method

Read the full prompt, the current non-test `lat.md/` design map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` and the domain docs named by the prompt), root `README.md` and `CHANGELOG.md`, then re-derived behavior from current `src/`. Every cited symbol was checked for a definition and for callers outside its defining file; a helper with no live caller is reported as a finding, not quoted as an implemented loop.

Symbol coverage: all 40 prompt-84 symbols are present with one definition each. Live callers confirmed for `CROP_PROTECTION_LABELS` (9 external files), `checkApplicationLabel` (2), `applicationViolationReasons` (1), `protectionProductLabel` (4), `CROP_STAGE_LADDER` (3), `REI_OVERRIDE_MODES` (read-only publisher), `reiOverrideConsequence` (2), `applySprayLabelChecks` (1), `checkZoneSprayBlocks` (1), `checkStandardSprayBlocks` (2), `createSprayWorkOrder` (1), `sprayLegalContextWithBuffer` (1), `activateOperationWorkOrder` (2), `resistanceFactorAfterSpray` (1), `driftDepositionFactor` (2), `recordNeighbourComplaint` (2), `postLedgerEntry` (29), `scoreFarmRun` (8). No live caller found for `reiEntryOutcome` (finding L-03).

## Evidence classification

- **source-verified** — read directly in current `src/farmbench` during this audit.
- **committed-artifact** — a dated repository artifact (e.g. `docs/reference/scripted-year-baseline.json`); dated evidence, not proof of today's runtime.
- **historical** — a prior audit report used only as a lead.
- **runtime-probed** — none in this audit.

## Limitations

- Source-only arithmetic can establish a defect or an impossibility; it cannot prove a fixed-seed dispatcher path succeeds or that this persona is profitable.
- No persona-pure A/B season exists for this narrow strategy; seed-1 reference profitability does not establish it.
- Intermittent filesystem I/O contention during the audit was handled with retries; any file that could not be re-read is not claimed as verified.

