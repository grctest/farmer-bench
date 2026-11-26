# Verification record — stockperson audit

## Contract compliance

- Read: every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treated `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` as the implementation map. Did not read `plans/` or `deferred/` for status.
- Source-first: findings were formed from current `src/` before consulting prior reports; prior audits and committed artifacts were used only to preserve IDs/probes and to delimit evidence classes.
- Not run: `bun test`, the full `check` chain, live model providers, and dispatcher probes. Runtime is **not re-probed**; no runtime success is claimed anywhere in this audit.
- Not modified: source, tests, catalogs, configuration, `lat.md/`, or any sibling folder under `entity-readiness/`.

## Evidence labels

- **source-verified** — read directly from current `src/farmbench/**` during this audit. Every material claim in the stage documents carries this label.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`, root `README.md`, `CHANGELOG.md`: dated reproducibility evidence, not proof that today's source behaves identically and not stockperson-specific.
- **runtime-probed** — none.
- **historical** — design-doc statements in `lat.md/` where they describe intent rather than current wiring (notably `lat.md/scheduler.md`'s statement that `SPECIALTY_FOR_OPERATION` binds operations, and `lat.md/machinery-labor.md`'s standing-duty description).

## Trace chain verified in source

`TOOL_REGISTRY` (`tools/registry.ts:380`, built from per-domain entries at `:113-193`; duplicate names throw at `:432-441`) → `providerVisibleTools` (`:520`) / `exportToolSchemas` (`:586`) → `availableToolsForState` (`:498`, phase + `available` + `prerequisite` + `LIVESTOCK_ONLY_TOOLS`) → `validateToolArgs` (`runner/tool-validation.ts:39`, invoked `runner/dispatcher.ts:1169`) → `normalizeToolArgKeys` (`registry-types.ts:276`, invoked `dispatcher.ts:1387`) → `invokeTool` (`dispatcher.ts:798`) → handler (`tools/registry/workforce.ts:40`, `labor.ts:101/737`, `herd-health.ts:60`, `herd-work.ts:88`, `labor-performance.ts:29` etc.) → engine mutation (`engine/workforce.ts`, `engine/task-assignments.ts`, `engine/labor.ts`, `engine/labor-system.ts`, `engine/herd-health-programme.ts`, `engine/herd-work.ts`, `engine/species-husbandry.ts`) → scheduler/Night (`engine/scheduler/index.ts#runScheduler`, `engine/labor-system.ts#createLaborSystem:623`/`#runNightDomainPasses:583`, `engine/delegation.ts#advanceDelegationNight:237`) → observation (`engine/observe.ts#buildObservation:1669`, `engine/observe-views.ts:1917-2179`) → ledger/NAV (`engine/ledger.ts#postLedgerEntry:132`, `engine/scoring.ts#scoreFarmRun:813`, `engine/zone-observability.ts#livestockNavValueCents:304`) → invariants (`engine/state/invariants.ts#assertStateInvariants:89`, `invariants-extra.ts:483,1103`).

Caller-controlled economics, units, ids and phase/horizon checks applied across the chain: `hire_worker` wage/headcount/cert validation (`registry/labor.ts:104-245`), `pay_payroll` amount/cash bounds (`labor-payroll.ts:34-88`), `setStandingDuty` interval/cap/ids (`workforce.ts:192-233`), `attemptCertification` cost/retry/cap (`workforce.ts:544-577`), `runHealthDiagnostic` state-derived skill and ignored caller skill (`registry/herd-health.ts:67-70`), `advanceStandingDuties` unique notice ids (`workforce.ts:387-390`), absolute-day arithmetic for due dates (`herd-health-programme.ts:88-90`, `workforce.ts:308-315`), night mutation lock and idempotency (`dispatcher.ts:1014-1035,798-820`). Exception: FEC drench caller override (SP-04).

## Seed / ruleset / scenario / horizon

No runtime evidence was generated. The only artifact cited is `docs/reference/scripted-year-baseline.json`: `standard` ruleset, canonical opening, 365-day horizon, `scripted_farm_year` driver, seeds 1–3. That driver contains no `manage_workforce`/`stockperson` call, so it cannot establish stockperson technical or economic success. All arithmetic statements in these documents are source-derived, not seed-specific outcomes.

## Lat post-task step

`lat check` was invoked and returned **"Check failed"** with no diagnostic detail exposed through the tool; `lat locate` also failed to resolve a known section in this working copy. This audit did not modify `lat.md/` or any source file, so no documentation drift was introduced by this work. The failure is recorded here rather than treated as a passing validation; it does not form the basis of any finding or verdict.

## Verdict reconciliation

- Overall **Partially functional**: assignment, skill, training, payroll, injury/retention and several herd-health mutations are real, but `SP-01`, `SP-02`, `SP-03`, `SP-04`, `SP-12` prevent a fully functional end-to-end stockperson loop.
- Technical support **Partially functional** for the same reasons; payroll/retention stage 6 is technically complete.
- Economic **Not verifiable**: source-only plus a reference artifact that does not exercise the specialty.
- Findings: Critical 0, High 5 (`SP-01`, `SP-02`, `SP-03`, `SP-04`, `SP-12`), Medium 4 (`SP-05`, `SP-06`, `SP-07`, `SP-08`), Low 3 (`SP-09`, `SP-10`, `SP-11`).
