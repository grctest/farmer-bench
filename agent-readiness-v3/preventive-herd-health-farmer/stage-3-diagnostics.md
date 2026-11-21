# Stage 3 — Diagnostics

**Question:** Do diagnostics produce seeded noisy results, charge the veterinary account, and record results — and do those results change anything?

## Intended behavior (lat.md)

`lat.md/livestock-systems.md#Preventive herd health` says `runHealthDiagnostic` "charges the veterinary account, draws a noisy result on the `health.treatment` stream, records it" (`:55`). The persona's whole edge is that these scheduled diagnostics catch problems early.

## What works now

- `run_herd_diagnostic` is exposed, reachable and settles real cash. Seed-1 probe: `run_herd_diagnostic {herdId:'H-001',kind:'scc'}` returned `OK result 0.07` and reduced `finance.cashCents` by exactly **800** (the `scc` profile cost). The balanced posting debits `veterinary` and credits `cash` and re-derives cash from `accountBalanceCents(ledger,'cash')` (`src/farmbench/engine/herd-health-programme.ts:185-221`). FIXED (real settlement).
- The result is seeded and bounded: diagnostic tasks get `Math.round(draw*100)/100` from `uniform(seed, 'health.treatment', clock.day, phase, 0)`; `vaccinate` gets a Bernoulli-style `1`/`0` with 0.85 success (`src/farmbench/engine/herd-health-programme.ts:155-166`). Probe results: `preg_check 0.08`, `fec 0.18`, `scc 0.07`, `vaccinate 1`. The stream is seed-addressed, so replays are deterministic (`lat.md/simulation#Determinism`).
- The result is recorded on the bounded task and a notice is emitted: the status tool showed `status:'complete'`, `lastDoneDay`, `result` after a run (`src/farmbench/engine/herd-health-programme.ts:167-179`; `src/farmbench/tools/registry/herd-health.ts:108-110`). Probe notices tail included `{id:'NOTICE-HEALTH-H-001-0-4-scc', code:'HEALTH_DIAGNOSTIC', message:'scc on H-001: 0.07'}`.
- Skill gating is real *when invoked*: passing `operatorSkill: 0.1` for `lameness_score` (floor 0.6) returned `SKILL_TOO_LOW` (`src/farmbench/engine/herd-health-programme.ts:146-148`).

## What is broken or missing now

- **PHH-1 (Critical) — same-kind repeat on one day crashes the tick.** The notice id is `NOTICE-HEALTH-${herdId}-${clock.yearIndex}-${clock.day}-${kind}` with no `uniqueNoticeId` (`src/farmbench/engine/herd-health-programme.ts:202-209`). Probe: two `run_herd_diagnostic vaccinate` calls on day 1 produced two identical ids; the next `end_phase` threw `TypeError: state contains duplicate notice IDs` from `src/farmbench/engine/state/invariants.ts:842-844`. A prevention-first agent that re-runs a diagnostic on the same day (a natural thing to do when checking a result) aborts the season. A general dedup helper already exists (`src/farmbench/core/ids.ts#uniqueNoticeId`) but is not used here. FIX-1 covers dedup elsewhere; this call site was missed.
- **PHH-2 (High) — the results are inert.** A repo-wide search shows `healthProgramme` is read only by the health-programme module itself, the status tool, and the invariant checker. No Night pass, disease system, welfare score, milk grade, breeding resolver, or sale gate reads `healthProgramme[].result`. The `preg_check` result never touches gestation, `lameness_score` never touches lameness/disease, the `fec` result never reaches drench (PHH-7), and `scc` never touches milk component/SCC pricing (`src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor`). The agent pays for numbers that change no state. This is the core reason the "diagnostics catch problems" premise fails.
- **PHH-4 (Medium) — skill floors do not bind by default.** `run_herd_diagnostic` uses `numberArg(input, 'operatorSkill', 1)` (`src/farmbench/tools/registry/herd-health.ts:67`); omitting the argument yields skill 1, above every published floor (max 0.6). The probe's `preg_check` with no skill argument succeeded. The gate is only effective if the agent volunteers a low value, which no rational agent would. There is also no tool to read the owner's or a worker's skill to supply a truthful value.
- **Results are not surfaced as alerts.** Only *overdue* tasks generate alerts (`herdHealthAlerts` at `src/farmbench/engine/herd-health-programme.ts:280-292`); an abnormal `result` (e.g. high FEC EPG, high SCC) produces no alert and no action suggestion. Low.

## Exact fixes

- PHH-1 — In `runHealthDiagnostic` (`src/farmbench/engine/herd-health-programme.ts:202-209`), wrap the id in `uniqueNoticeId(base, state.notices)` from `src/farmbench/core/ids.ts`, as done in other notice sites; add a dispatcher regression test that runs the same diagnostic twice in one day and then advances a phase without throwing.
- PHH-2 — Wire results into their domains: pass the latest `fec` result into `runDrenchDecision` (PHH-7); let a high `scc` result feed `milkSccDiscountFactor`/health drift; let `lameness_score` feed the lameness pathogen pressure or foot-care duty; let `preg_check` confirm `advanceGestation`. At minimum, emit a graded `HEALTH_RESULT_ABNORMAL` alert with an enabling tool when a result crosses a published threshold. Cite from `lat.md/livestock-systems.md#Preventive herd health`.
- PHH-4 — Derive `operatorSkill` from state (owner skill or assigned worker) in `src/farmbench/tools/registry/herd-health.ts:67` instead of defaulting to 1, and reject a caller-supplied override (or clamp it to the true value); add a `get_owner_status`/worker-read path as the enabling source.
- Add an abnormal-result alert and expose the result history through the consolidated health status tool from Stage 1.
