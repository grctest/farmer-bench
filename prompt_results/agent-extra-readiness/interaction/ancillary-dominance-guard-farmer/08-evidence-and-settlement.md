# Stage 8 — Evidence and settlement

**Question.** Does a fixed-seed 365-day year produce observable evidence that
the guard holds and capped calls settle real cash, or is the mechanic cosmetic?

## Source evidence (source-verified)

- Persisted seam: `src/farmbench/engine/state/types.ts` `ExtendedSystemsState.ancillary`
  (~219): `incomeCents`, `capYearIndex`, `capDay`, `capPhase`,
  `recordedThisPhaseCents`, written at `tools/registry/finance.ts` 3192–3201.
- Bounding invariant: `src/farmbench/engine/state/invariants-extra.ts` ~2790–2831
  (non-negative, season ceiling, valid phase, phase total ≤ phase cap), reached
  from `engine/state/invariants.ts#assertStateInvariants` on night close and
  persisted reads (`simulation#Farm state and invariants`).
- Notice evidence: `ANCILLARY_DOMINANCE` code defined at
  `src/farmbench/engine/finance-system.ts#ANCILLARY_DOMINANCE_NOTICE_CODE` (56);
  emitted once per phase at first ceiling trip (`finance.ts` 3165–3182); night
  sweep emits `ANCILLARY_INCOME` when the seam exists
  (`engine/finance/compliance-night.ts` 239–252).
- Fixed-seed scripted drivers call the tool: `runner/scripted.ts` 908,
  `runner/scripted-day-loop.ts` 485, `runner/lifecycle-drivers-environmental.ts`
  1499–1505 (an "ancillary income rate" lens). None of these is a cap-farming
  probe; the committed `docs/reference/scripted-year-baseline.json` is a
  profitability baseline, not a cap-ceiling artifact.
- Exploit coverage: `src/farmbench/validity/exploits.ts#EXECUTED_EXPLOIT_PROBES`
  includes `ancillary_ghost` (~753–755) which only calls `accept_custom_job`
  with a missing offer — it does not assert a season cap ceiling or strike
  count.
- No fixed-seed dispatcher probe was run in this audit (operator instruction),
  and no live provider/LLM API was invoked.

## What works

- The mechanic is **not cosmetic**: capped partial calls post balanced ledger
  entries (stage 5), caps and season totals are persisted, an invariant bounds
  them, a dominance notice is emitted, and the result `data` reports
  `cappedCents`/`dominanceTripped`/`dominanceBlocked`.
- Replay identity is preserved: optional seam is canonically omitted when
  absent (`state-model#Core and extensions`), so a run that never books
  ancillary income keeps its hash.

## What is broken / missing for an AI agent

- No committed artifact demonstrates a cap-farming year holding the ceiling or
  proving zero strikes after repeated capped calls. The dominance ratio is not
  expressed as a share of NAV (`validity/validity.md` dominance gate needs ≥4
  strategies/seeds, but no ancillary cap-farming strategy exists).
- The two-path season-counter split (stages 3–4) means even a committed probe
  written against only one path would miss the combined ceiling.

## How to fix

Add an opt-in fixed-seed `--seed 1` dispatcher probe that (a) posts an offer,
(b) calls `record_ancillary_income` repeatedly across phases/days until the
season ceiling, (c) calls `accept_custom_job` against the combined counter,
(d) asserts total ancillary cash ≤ one published ceiling, and
(e) asserts `phaseLocks` is empty (no strikes) and a dominance notice fired.
Publish the artifact under `docs/reference/` and wire it into the dominance
gate evidence.

**Runtime note.** Runtime behavior was not re-probed in this audit; the above
is derived solely from current source and committed docs.
