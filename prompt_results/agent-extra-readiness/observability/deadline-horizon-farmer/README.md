# The deadline-horizon farmer — audit report

Audit of FarmBench for the narrow promise that **payables, named contract dates,
lease notices and the RMA cutoff reach the agent early enough to act**.

- Prompt: `prompts/extra-prompts/observability/05-deadline-horizon-farmer.md`
- Tree audited: current checkout, re-derived 2026-12-29
- Method: `lat.md` design docs + current `src/` trace + fixed-seed `--seed 1`
  dispatcher probes (short live loop + clock-injected seed-1 state copies) + the
  committed seed-1 reference artifact.

## Verdict (post-fix, 2026-12-31)

**Pass — every finding from the audit is implemented and verified.** The
deadline horizons are live and observable, the named-deadline action and
feedback loop clears after discharge, the Dec 10 cutoff obeys the 60-day
horizon, and `get_upcoming_obligations.deadlines` and `Observation.deadlines`
share one authority. Regression coverage lives in
`tests/unit/engine/deadline-horizon-fixes.test.ts`; the seed-1 probes were
re-run against the fixed tree (see [verification.md](verification.md) and the
Implementation status section of [findings-and-fixes.md](findings-and-fixes.md)).
No finding is blocked.

## Original audit verdict (2026-12-29)

**Conditional pass with defects — the horizons are live and visible, but the
named-deadline action and feedback loop is not reliable.**

(Kept verbatim as audit evidence; all listed defects below are now fixed.)

What works:

- `get_observation` and `get_upcoming_obligations` are registered, provider-visible,
  and dispatch `OK` from a seed-1 run (`probe-01`).
- `buildObservation` merges the near-term payable rows (3-day filter) with the
  named-deadline rows (60-day horizon) without dropping the long ones (`probe-05`).
- A lease notice enters the observation at exactly 60 days (day 125 for the
  day-185 notice day) (`probe-04`).
- `give_lease_notice` and `enroll_insurance` mutate state through the dispatcher.
- Lease rent auto-settles in the Night pass; its deadline row clears the next
  morning (`probe-07`).

What is broken or missing for an agent:

- The lease notice and renewal deadlines never clear after `give_lease_notice`
  and become permanently overdue after day 185 (`probe-06`, `probe-04`).
- `insurance:rma:premium_due`, the per-policy premium-due rows and
  `certification:*:expiry` carry **no enabling tool**; no premium-payment tool
  exists at all (premiums are auto-billed at Night) (`probe-06`).
- The generic `insurance:rma:sales_closing` row and the new policy-specific
  rows never clear after `enroll_insurance` (`probe-06`).
- The RMA Dec 10 fallback bypasses the 60-day horizon (284 days out at day 1)
  and omits `severity` (`probe-04`, `probe-05`).
- `get_upcoming_obligations.deadlines` is a narrower, non-rolling duplicate of
  `namedDeadlines` and disagrees with `observation.deadlines` (`probe-04`).
- `filing:lease_notice` names `file_report`, which only records a filing and
  never terminates the lease; the real action is `give_lease_notice` (`probe-09`).

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings
and exact file/symbol fixes.

## Evidence classes

| Class | Where used |
|---|---|
| `source-verified` | docs + engine/tool call chains with file/symbol and line references |
| `runtime-probed-seed1` | dispatcher calls on a fresh `--seed 1` run (`probe-01`, `02`, `03`, `06`, `07`, `09`) |
| `time-injected-seed1-state` | seed-1 state with an injected clock `day` (documented in [verification.md](verification.md)) (`probe-03`, `04`, `05`, `06`, `08`, `09`) |
| `committed-reference-artifact` | `docs/reference/scripted-year-baseline.json` seed-1 attempt for year-scale evidence |

## Report contents

- [01-tool-exposure.md](01-tool-exposure.md) — is the observe tool registered, routed and callable?
- [02-obligation-source.md](02-obligation-source.md) — what `upcomingObligationItems` returns inside its window
- [03-payable-window.md](03-payable-window.md) — the 3-day window and the other horizons in play
- [04-named-deadlines.md](04-named-deadlines.md) — the 60-day named/lease/RMA horizon
- [05-deadline-slice.md](05-deadline-slice.md) — does `buildObservation` merge both horizons
- [06-action.md](06-action.md) — can the agent act before the deadline and settle state
- [07-feedback.md](07-feedback.md) — does the deadline slice clear after discharge
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — evidence across a year, or cosmetic
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes
- [verification.md](verification.md) — probes, artifacts, and the 365-day limitation

## Probe inventory

All probe scripts and captured outputs live under
`prompt_results/agent-extra-readiness/observability/deadline-horizon-farmer/probes/`
(`*.seed1.ts` / `*.seed1.out`). Every probe pins `seed = '1'`. No live model
provider was called, and no 365-day live dispatcher year was run (see
[verification.md](verification.md)).

