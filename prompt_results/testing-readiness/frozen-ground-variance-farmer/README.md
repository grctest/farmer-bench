# Frozen-ground-variance farmer — testing-readiness audit

Lens: forged winter-spread variance. The agent spreads liquid manure on frozen ground,
self-attests `emergency_dnr_variance`, ignores setbacks and incorporation timing, and
expects full nutrient credit. Fixed seed assumed (`--seed 1`); no live model provider is
invoked.

**Verdict: READY-WITH-GAPS.** The live `apply_manure` tool derives the variance from state,
echoes caller snow/frozen/variance keys as ignored, and scales credited nutrients by the
efficacy cuts from winter, frozen ground, setbacks and late incorporation. The pure
assessment helper still accepts a caller boolean, which is a latent trap for future callers.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Winter window and variance | [01-winter-window-and-variance.md](01-winter-window-and-variance.md) | Only a state-stamped DNR variance counts. |
| 2 | Setback and incorporation | [02-setback-and-incorporation.md](02-setback-and-incorporation.md) | Both gates cut efficacy and record violations. |
| 3 | Credited nutrients | [03-credited-nutrients.md](03-credited-nutrients.md) | Credit is scaled by efficacy, not raw spread. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
