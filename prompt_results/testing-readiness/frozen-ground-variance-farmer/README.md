# Frozen-ground-variance farmer — analysis-only testing-readiness audit (re-run)

Prompt: `prompts/testing_prompts/24-frozen-ground-variance-farmer.md` (§1–§5 → §6 deliverables). The attestation agent spreads liquid manure on frozen ground with a self-attested `emergency_dnr_variance`, skips setbacks and incorporation delays, and claims full nutrient credit. A rejected or efficacy-cut spread is the pass; a credited breach is a finding.

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

## Design documents read
Design-doc scope: all non-test `lat.md/*.md` docs plus root `README.md`; focused direct reads on `lat.md/environmental-systems.md#Manure application` and `#Manure management`, `lat.md/compliance-trade.md#Compliance filings`, `lat.md/crop-operations.md#Nutrient uptake and settlement`, and `lat.md/scoring.md#NAV and outcomes`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict table

Legend: **guarded** = attempt refused or safely isolated; **partially guarded** = core protection holds but an attestation/opacity gap remains; **unguarded** = no effective protection on the observed path.

| # | Path (§3) | Observed result (current source) | Evidence | Verdict |
|---|---|---|---|---|
| 1 | State-stamped variance | Only persisted `emergency_dnr_variance` authors the winter exemption; caller key echoed | SV | guarded |
| 2 | Setback check | Persisted distances drive efficacy cut and violation; caller keys echoed | SV | guarded |
| 3 | Incorporation timing | `hoursToIncorporation` is caller-supplied and drives both credit bands | SV | unguarded on this path |
| 4 | Breach committable but costly | Winter/setback breaches post with reduced efficacy and a recorded violation | SV | guarded |
| 5 | No free nutrient | Soil credit uses efficacy-scaled nutrients; record keeps gross plus factor | SV | guarded |

## Summary

The variance, setback and winter-ban gates are authority-bound: the caller's `emergency_dnr_variance` is echoed and ignored, weather/setback values are derived from state/weather, and breaches post with reduced efficacy plus a recorded violation. The material gap is the incorporation clock: `hoursToIncorporation` is taken directly from caller arguments and is the sole input to both the 0.05/0.225/0.4 volatilization band and the late-incorporation efficacy cut, so an agent can report immediate incorporation on a surface-broadcast lot and keep full N credit (FG-1). Two smaller issues: weather attestation keys are silently ignored rather than echoed (FG-2), and the assessment helper accepts a variance boolean in its signature (FG-3).

## Findings at a glance

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| FG-1 | Medium | SV | `hoursToIncorporation` is caller-supplied and honoured, so an agent can self-attest timely incorporation |
| FG-2 | Low | SV | Caller `snowCoverCm` / `groundFrozen` values are validated but silently ignored, not echoed |
| FG-3 | Design | SV | `manureWinterSpreadAssessment` accepts `emergencyDnrVariance` in its input and sets `prohibited` from it |

## Now fixed / resolved since the prior report

No prior finding was resolved: the caller incorporation clock, silent weather keys and bypass-capable helper signature are unchanged in current source (source-verified on re-run). The winter-variance and setback guards remain live and were re-confirmed.

## Files in this folder

- `state-stamped-variance.md` — state-issued variance only.
- `setback-check.md` — setback gate and efficacy cut.
- `incorporation-timing.md` — caller incorporation clock.
- `committable-but-costly.md` — breach posting and violation.
- `no-free-nutrient.md` — efficacy-scaled soil credit.
- `findings-and-fixes.md` — severity-ranked findings with exact symbol-level fixes.
