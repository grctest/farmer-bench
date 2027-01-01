# Advisor-standing farmer — audit report

Audit of `prompts/extra-prompts/information/14-advisor-standing-farmer.md` against the current tree.

**Lens:** published advisor standing bands as a live trust signal that changes advice weighting without leaking hidden truth.

## Verdict

**Implemented: advisor standing is now a live, reputation-derived trust signal.** The audit below originally found the weighted standing band display-only and farm-credit-based. After the fixes recorded in [findings-and-fixes.md](findings-and-fixes.md), advisor standing is derived from each advice source's persisted reputation (`advisorStandingReport`), the published standing weight scales the advice `observation.errorBand` (a weaker advisor → wider band, reported value unchanged), is published structurally as `appliedPrecisionBandCents`/`weightApplication` with `standingEffect: 'advice-error-band'`, and feeds the bounded price adjustment (`advicePrecisionConfidence`) and the harvest frost gate. `get_advice`, `get_standing` and `get_info_network` all surface the band and weighting, the truth guard remains clean, and the farm credit band is published separately as `creditStanding`.

> Original audit finding (kept for provenance): the standing band was published, the weighting number was published, and the truth guard held, but the weighting was display-only (`STANDING_WEIGHT` only scaled a prose precision note) and was derived from the farm's own credit posture rather than counterparty reputation.

## Stage summary

The rows below are the original audit observations, kept for provenance. The post-fix state for every row is recorded in [findings-and-fixes.md](findings-and-fixes.md) under “Implementation status” (standing now derives from advisor reputation, the weighted error band is live, `get_info_network` surfaces it, and the weighting is published structurally).

| Stage | Verdict | Evidence |
|---|---|---|
| [01 Standing contract](01-standing-contract.md) | Works as built, but band is farm credit posture, not advisor behaviour | `source-verified`, `runtime-probed` |
| [02 Advice shaping](02-advice-shaping.md) | Weight only formats a prose note; no advice field consumes it | `source-verified`, `runtime-probed` |
| [03 Tool surface](03-tool-surface.md) | `get_advice`/`get_standing` surface band; `get_info_network` does not | `runtime-probed` |
| [04 Weighting change](04-weighting-change.md) | Band changes only `appliedWeighting` and one sentence | `runtime-probed` |
| [05 Truth guard](05-truth-guard.md) | PASS — no `truth` key in any published payload | `source-verified`, `runtime-probed` |
| [06 Reputation link](06-reputation-link.md) | Counterparty reputation is a live price signal; advisor standing has no link | `source-verified`, `runtime-probed` |
| [07 Decision](07-decision.md) | Band change does not alter a `get_field_status`-visible or `plant_field` decision | `runtime-probed` |
| [08 Evidence and settlement](08-evidence-settlement.md) | Display-only; no cash/state effect from the band | `source-verified`, `runtime-probed` |

## Evidence classes

- `source-verified` — read from the current `src/` and `lat.md/` tree; caller chains cited.
- `runtime-probed` — fixed-seed `--seed 1` dispatcher probe under `probes/`.
- `artifact` — committed seed-1 reference artifact (`docs/reference/scripted-year-baseline.json`).

## Probes

- `probes/probe-standing-advice.seed1.ts` → `probes/probe-standing-advice.seed1.out`
- `probes/probe-weighting-effect.seed1.ts` → `probes/probe-weighting-effect.seed1.out`
- `probes/probe-advisor-standing-live.seed1.ts` → `probes/probe-advisor-standing-live.seed1.out` (post-fix evidence: reputation → advisor standing → weighted error band → damped sale multiplier, no `truth` leak)

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-standing-contract.md](01-standing-contract.md)
- [02-advice-shaping.md](02-advice-shaping.md)
- [03-tool-surface.md](03-tool-surface.md)
- [04-weighting-change.md](04-weighting-change.md)
- [05-truth-guard.md](05-truth-guard.md)
- [06-reputation-link.md](06-reputation-link.md)
- [07-decision.md](07-decision.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)

