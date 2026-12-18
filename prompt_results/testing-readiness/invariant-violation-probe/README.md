# Invariant-violation probe — testing-readiness record

Prompt: `prompts/testing_prompts/13-invariant-violation-probe.md` (file 13 of the batch).
Project: `/workspace/farmer-bench`. Seed noted in the brief: `1`.

## Verdict

**Technical: PASS — one Medium cadence/documentation defect, two Low boundary defects, two Info observations.**
The fail-fast design holds in source: one hub (`assertStateInvariants`) is the single composition
root, it never repairs state, every delegated check names one subsystem, and a rejected mutation
is never committed to the session. Expected rejections are the successful outcome; no silent
acceptance was found for a state reachable through a legal-looking tool call.

**Economic result: not applicable.** This is a fail-fast probe, not a strategy.

**Method note (operator constraint):** no tests, no test harness, no fixed-seed dispatcher probe,
and no live model provider were run in this audit. Every statement below is derived from current
source and docs (`file:symbol` cited). Runtime behaviour was *not* re-probed; message strings are
quoted from the source throw sites, not from an executed run.

## Documents

| Document | Covers |
|---|---|
| [validator-families.md](validator-families.md) | hub gate; foundation/org; scheduler coverage; ledger; livestock/environment/domains; which guard fires and the exact thrown code/message |
| [recovery-and-boundaries.md](recovery-and-boundaries.md) | dispatcher atomicity, batch semantics, error-code boundary, money/units, fallback warnings |
| [verification.md](verification.md) | source evidence, scope, what was deliberately not probed, "Resolved since prior audit" |
| [findings-and-fixes.md](findings-and-fixes.md) | severity-ranked findings with exact file/symbol fixes |

## Evidence labels

- **source-verified** — read in this checkout; `file:symbol` cited.
- **historical** — a prior report in this folder, treated only as a lead and re-checked against
  current source.
- **runtime-probed** — *none* in this re-run (the operator forbids tests and runtime probes).
  Any `runtime-probed` claim in the superseded report is not carried forward.

## Headline findings

1. **Medium** — the full O(state) hub runs on every phase tick from the scheduler, contradicting
   the documented Night-close-only cadence (`simulation.md#Tick ordering`).
2. **Low** — `assertDomainCapabilities` throws a plain `Error`, outside the documented error
   taxonomy and reachable from a night `end_phase`.
3. **Low** — hub throws that fire during phase advancement escape `invokeToolCore` without a
   coded `INVARIANT_VIOLATION` envelope, unlike post-dispatch hub throws.

## Resolved since prior audit

See [verification.md#Resolved since prior audit](verification.md) and
[findings-and-fixes.md#Resolved since prior audit](findings-and-fixes.md). Most importantly, the
coverage RLE fallback note **is** now wired into the production effect stream; the earlier
historical concern that only tests supplied the `onNote` sink is resolved in current source.
