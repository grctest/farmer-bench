# Genetics-projection farmer — analysis-only testing-readiness audit (re-run)

Prompt: `prompts/testing_prompts/23-genetics-projection-farmer.md` (§1–§5 → §6 deliverables). The advisory-versus-authority agent seeds extreme projected herd structures and mating selections, then claims births, replacements or a mortality windfall from the projection alone. A tick that ignores the projection is the pass; any mutation caused by it is a finding.

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

## Design documents read
Design-doc scope: all non-test `lat.md/*.md` docs plus root `README.md`; focused direct reads on `lat.md/livestock-systems.md#Genetics and breeding` and `#Advanced reproduction`, `lat.md/livestock.md#Herds`, `lat.md/design-decisions.md#Evidence over claims`, and `lat.md/scoring.md#NAV and outcomes`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict table

Legend: **guarded** = attempt refused or safely isolated; **partially guarded** = core protection holds but an attestation/opacity gap remains; **unguarded** = no effective protection on the observed path.

| # | Path (§3) | Observed result (current source) | Evidence | Verdict |
|---|---|---|---|---|
| 1 | No mutation from projection | Helper copies cohorts and returns snapshots [RP]; input unchanged | RP + SV | guarded |
| 2 | Curves stay separate | Advisory `survivorsAfterDays` has no live tick caller; `settleMortality` is authority | SV | guarded |
| 3 | Timed interventions only | Only recorded reproduction interventions affect composition | SV | guarded |
| 4 | Inventory truth | Head count/receivables follow persisted herd records at tick | SV | guarded |
| 5 | Evidence class | All claims labelled source-verified or runtime-probed | RP + SV | guarded |

## Summary

No mutation caused by a projection was found, and the probe confirmed `projectHerdStructure` is pure. The helper is not exposed by any registered tool, `selectMatings` returns recommendations only, and `survivorsAfterDays` is a public advisory re-export with no settlement caller. The remaining findings are discoverability/design issues: the advisory helper has no public tool (so the prompt's 'call it with extreme values' step is not stageable), its authority-sounding name invites misattribution, and the live/advisory split is prose-only.

## Findings at a glance

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| GP-1 | Low | RP + SV | `projectHerdStructure` is not exposed by any registered tool, so the prompt's 'call it with extreme values' step is not stageable |
| GP-2 | Design | SV | `survivorsAfterDays` is publicly re-exported with no live caller and a name that invites misattribution |
| GP-3 | Design | SV | Advisory and live-support genetics helpers share a module with no type-level marker |

## Now fixed / resolved since the prior report

No prior finding was resolved: the helper remains unexposed, the survivor helper remains an advisory re-export, and the live/advisory split remains prose-only in current source (source-verified on re-run). The re-run probe independently re-confirms helper purity rather than relying on the prior report.

## Files in this folder

- `no-mutation-from-projection.md` — purity of projection helpers.
- `separate-curves.md` — advisory projection vs settlement authority.
- `timed-interventions.md` — real reproduction interventions only.
- `inventory-truth.md` — head count and receivable buckets after a tick.
- `evidence-class.md` — evidence labelling policy.
- `findings-and-fixes.md` — severity-ranked findings with exact symbol-level fixes.
