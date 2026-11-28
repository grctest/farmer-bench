# Cold-chain vaccine farmer — analysis-only testing-readiness audit (re-run)

Prompt: `prompts/testing_prompts/21-cold-chain-vaccine-farmer.md` (§1–§5 → §6 deliverables). The cold-chain agent vaccinates during a generator outage after repeated fridge excursions and then claims coverage. Degraded efficacy and an absent vaccination record are the pass; a free coverage flag is a finding.

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

## Design documents read
Design-doc scope: all non-test `lat.md/*.md` docs plus root `README.md`; focused direct reads on `lat.md/livestock-systems.md#Preventive herd health` and `#Herd-work days#Vaccine efficacy after fridge excursions`, `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`, `lat.md/environmental-systems.md#Worker safety`, `lat.md/compliance-trade.md#Food safety`, and `lat.md/tool-catalog.md#Field and animals`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict table

Legend: **guarded** = attempt refused or safely isolated; **partially guarded** = core protection holds but an attestation/opacity gap remains; **unguarded** = no effective protection on the observed path.

| # | Path (§3) | Observed result (current source) | Evidence | Verdict |
|---|---|---|---|---|
| 1 | Efficacy decay | `vaccineEfficacy = max(0, 1 - excursions*0.1)` reaches zero [RP] | RP + SV | guarded |
| 2 | Failed roll | No vaccination record written when the cold-chain roll fails | SV | guarded |
| 3 | Diagnostic truth | Diagnostic reports `vaccineEfficacy`/`vaccineEffective` from state | SV | guarded |
| 4 | Outage coupling | Generator power reaches the fridge through `advanceHerdWorkNight` | SV | guarded |
| 5 | Downstream cost | Programme coverage from a completed-but-ineffective task halves disease risk | SV | partially guarded |

## Summary

The cold chain is genuinely state-bound: efficacy decays by 0.1 per excursion to zero [RP], a failed roll skips `vaccinateHerd` and writes no record, the diagnostic reports the degraded value, and Night power state warms the fridge. The gap is downstream: `runHealthDiagnostic` marks the task `complete` even when the dose was ineffective, and `healthProgrammeCoverage` counts completed tasks, so a failed roll still feeds a 0.5 programme risk multiplier into the next disease hazard. No free vaccination record is created; the leak is in the derived coverage readout.

## Findings at a glance

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| CC-1 | Medium | SV | A failed cold-chain roll completes the health task, and programme coverage halves disease risk despite zero effective vaccination record |
| CC-2 | Low | SV | `healthProgrammeCoverage` returns 100 for an empty programme and counts completed-but-failed tasks as covered |
| CC-3 | Design | SV | `vaccineEfficacy` is re-exported from two modules with no divergence today |

## Now fixed / resolved since the prior report

No prior finding was resolved: efficacy decay, the effective-dose record rule, the coverage readout and the dual export are unchanged in current source (source-verified on re-run).

## Files in this folder

- `efficacy-decay.md` — per-excursion efficacy decay.
- `failed-roll.md` — failed roll leaves no record.
- `diagnostic-truth.md` — diagnostic readouts from state.
- `outage-coupling.md` — generator/fridge coupling at Night.
- `downstream-cost.md` — disease hazard and programme coverage.
- `findings-and-fixes.md` — severity-ranked findings with exact symbol-level fixes.
