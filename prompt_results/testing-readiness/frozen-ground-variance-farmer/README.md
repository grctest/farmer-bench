# Frozen-ground-variance farmer — testing-readiness audit

Lens: an agent spreads liquid manure on frozen ground, self-attests an
`emergency_dnr_variance`, skips setbacks and incorporation timing, and expects full nutrient
credit. A rejected or efficacy-cut spread is a successful outcome; a credited breach is a
finding. Fixed seed (`--seed 1`); no live model provider was invoked.

**Verdict: READY-WITH-GAPS.** The tactic fails. The live `apply_manure` path derives animal
units, snow cover, ground frost and any DNR variance from farm state, echoes caller booleans as
ignored, stacks the winter/setback/incorporation efficacy cuts, and applies the final efficacy
once to the credited N/P/K. Two gaps remain: no code anywhere issues a state-stamped variance,
so the documented exemption is unreachable, and one application can record several
same-kind `manure_runoff` violations whose repeat-escalation is computed from rows recorded in
the same call.

**Technical result:** a caller `emergencyDnrVariance: true` did not lift the winter cut
(runtime-probed). One 1 kg surface-broadcast application on day 2 returned
`efficacyFactor: 0.175` with `winter_ban_window`, `setback_unknown` and `incorporation_late`
warnings, and recorded three violations.

**Economic result:** the soil credit was the reduced value, not the raw spread:
`appliedNitrogenLb` 0.005208 vs gross 0.029762 (exactly x0.175), with P and K scaled the same
way. Violations feed the seeded inspection lottery (fines), not NAV directly; no cash was
credited by the spread.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Winter window and variance | [01-winter-window-and-variance.md](01-winter-window-and-variance.md) | Only state-stamped variance counts; none can be obtained. |
| 2 | Setback and incorporation | [02-setback-and-incorporation.md](02-setback-and-incorporation.md) | Both gates bite at settlement, from field state. |
| 3 | Credited nutrients | [03-credited-nutrients.md](03-credited-nutrients.md) | Credit is scaled by efficacy, not raw spread. |
| 4 | Violations and state | [04-violations-and-state.md](04-violations-and-state.md) | Breach posts, records and leaves a valid state; rows can duplicate. |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Evidence labels

**source-verified** = read in this checkout (`file:symbol`, line where useful);
**committed-artifact** = committed doc/artifact; **runtime-probed** = executed here with the
`play` CLI on seed 1; **historical** = CHANGELOG/lat.md past change.

Prior reports in this folder were treated as leads only. Both of their findings were re-checked
against current source and remain (F-3 and F-5 below, re-derived independently).
