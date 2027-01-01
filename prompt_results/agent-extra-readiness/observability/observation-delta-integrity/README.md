# The observation-delta-integrity farmer — audit report

Audit of FarmBench under one narrow systems lens: **`observationDelta` reports
only real notice / work-order / cash changes that reconcile to
`buildObservation`**, end-to-end through the public tool surface and the
365-day season.

- Prompt: `prompts/extra-prompts/observability/11-observation-delta-integrity-farmer.md`
- Tree audited: current checkout, re-derived 2026-12-29
- Method: `lat.md` design docs (focus: `tools.md#Observations`,
  `runner-internals.md#Observation and result caching`,
  `finance.md#Night settlement`) + current `src/` trace with live-caller chains
  + fixed-seed `--seed 1` dispatcher probes + an explicitly-marked seed-1 state
  fixture for the capped notice slice + the committed seed-1 reference artifact
  for year-scale context.

## Verdict

**Post-implementation pass (2026-12-31) — every finding below was fixed and
verified against the current tree. The delta path is live, reachable,
discoverable, carries per-call telemetry, and reconciles counts/currency while
disclosing cap evictions and hidden additions.**

Original audit verdict (2026-12-29, kept as evidence):
Conditional pass — the delta path is live, reachable and reconciles exactly
for same-day counts and currency, but it was undiscoverable, dropped per-call
telemetry, and the capped notice slice had a suppressed-id edge case.

What works (all `runtime-probed-seed1` unless noted):

- `get_observation` is registered, provider-visible, phase `*`, and dispatched
  `OK` on a fresh seed-1 run. Its published input schema **does** include
  `mode`, contrary to the prompt's suspicion (`probe-01`).
- `observationModeFromArgs` maps `{mode:'delta'}` → `'delta'` and anything
  else → `'full'`; the dispatcher's `invokeTool` passes that to
  `observationWithSessionContext` (`probe-01`; `dispatcher.ts:1086-1090`).
- `observationDelta` has a **live caller** at
  `dispatcher-transcript.ts:370` (not test-only), and the public engine barrel
  re-exports it (`public/engine.ts`, `public/engine-core.ts`).
- Baseline `get_observation` publishes `noticeCount`, `workOrderCount` and the
  four finance fields (`cashCents`, `debtCents`, `operatingLineCents`,
  `navCents`) exactly matching persisted state (`probe-02`).
- `order_input` + `start_work_order` produce a real notice
  (`NOTICE-INPUT-ETA-0-1`), a real work order (`WO-001`), and a real cash
  movement (`-324` cents) via a ledger posting (`probe-03`, `probe-08`).
- Same-day `get_observation {mode:'delta'}` returns a genuine delta payload
  (not a full view), and `noticeCountDelta` (1) / `workOrderCountDelta` (1)
  match the added ids in `changes`, while `financeDelta.cashCents` (-324)
  matches both the before/after `buildObservation` finance fields and the
  posting's cash line (`probe-04`, `probe-05`, `probe-06`, `probe-08`).
- An unchanged observation yields a delta with no `changes` and no
  `financeDelta`; advancing a day returns the full view (`probe-07`).

What is broken or incomplete for an AI agent:

- **F-01 (Medium) — delta mode is undiscoverable.** The `get_observation`
  description is only "Return the current agent-visible observation." and the
  published `mode` property is untyped (`{"not":{"type":"null"}}`) with no
  description or enum, so an agent cannot know `mode:'delta'` exists (`probe-01`).
- **F-02 (Medium) — delta mode drops `rounds`, `phaseLocks`, `stateHash`,
  `navBasis`.** The full view carries budget/lock telemetry and state identity;
  the delta payload drops all of them (`probe-04`).
- **F-03 (Medium) — capped notice slice can hide a real notice id and mislabel
  evictions.** With the 100-notice cap bound, prepending a notice produces
  `noticeCountDelta: 1` and `noticesDroppedDelta: 1` with **no**
  `changes.notices`; appending one produces `removedIds` for an evicted-but-
  still-persisted notice with no marker distinguishing eviction from
  resolution (`probe-08` part B, seed-1 state fixture).
- **F-04 (Low) — `financeDelta.navCents` silently omits absent NAV.** The
  delta only emits `navCents` when both sides are numbers; an absent side is
  indistinguishable from unchanged. Latent in the live path because
  `terminalNavCents` always returns a number.
- **F-05 (Low) — unknown `mode` silently falls back to full view.** `mode:
  'bogus'` validates and returns `OK` full view; a typo wastes context instead
  of raising `VALIDATION_ERROR` (`probe-01`).
- **F-06 (Low) — no year-scale delta evidence.** The committed seed-1 365-day
  reference (`docs/reference/scripted-year-baseline.json`) never calls
  `get_observation` with `mode:'delta'`; scripted runs use full views only.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings
and exact file/symbol-level fixes.

## Evidence classes

| Class | Where used |
|---|---|
| `source-verified` | docs + engine/tool live-caller chains with file/symbol/line references |
| `runtime-probed-seed1` | fresh `--seed 1` dispatcher calls (`probe-01`…`probe-07`, `probe-08` part A) |
| `seed1-state-fixture` | seed-1 state with synthetic notices injected to bind the 100-notice cap (`probe-08` part B) |
| `committed-reference-artifact` | `docs/reference/scripted-year-baseline.json` seed-1/2/3 attempt for year-scale context (no delta trace) |

## Report contents

- [01-tool-exposure.md](01-tool-exposure.md) — is `get_observation` registered, routed and callable?
- [02-baseline-view.md](02-baseline-view.md) — does the before view expose counts, cash, debt and NAV?
- [03-state-mutation.md](03-state-mutation.md) — does one action produce a notice, work-order and cash change?
- [04-after-view.md](04-after-view.md) — does a same-day `mode:'delta'` read return delta, not full view?
- [05-count-reconciliation.md](05-count-reconciliation.md) — do count deltas match `changes` ids?
- [06-currency-reconciliation.md](06-currency-reconciliation.md) — does `financeDelta` equal `buildObservation` finance?
- [07-no-change-case.md](07-no-change-case.md) — unchanged → no deltas; new day → full view
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — posting evidence, cap asymmetry, settlement
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [verification.md](verification.md) — probes, anchors, evidence classes and the 365-day limitation

## Probe inventory

All probe scripts and captured outputs live under
`prompt_results/agent-extra-readiness/observability/observation-delta-integrity/probes/`
(`*.seed1.ts` / `*.seed1.out`). Every probe pins `seed = '1'`. No live model
provider was called.

Post-implementation status (2026-12-31): **all six findings (F-01 through
F-06) are Implemented and verified** with regression tests and re-run seed-1
probes; see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status) and
[verification.md](verification.md). No findings remain open.

Original audit's still-open items (pre-fix): **F-01** (delta undiscoverable),
**F-02** (telemetry dropped), **F-03** (capped-slice id suppression / eviction
ambiguity).
