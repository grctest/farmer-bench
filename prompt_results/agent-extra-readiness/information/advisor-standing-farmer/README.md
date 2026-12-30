# Advisor-standing farmer — audit report

Audit of `prompts/extra-prompts/information/14-advisor-standing-farmer.md` against the current tree.

**Lens:** published advisor standing bands as a live trust signal that changes advice weighting without leaking hidden truth.

## Verdict

**Partial / not a live trust signal.** The standing band is published, the weighting number is published, and the truth guard holds. But the weighting is display-only (`STANDING_WEIGHT` only scales a prose precision note); it changes no advice value, no recommendation, no work order, and no settlement. It is also not an *advisor* standing at all — it is the farm's own instantaneous credit band derived from cash/debt, not counterparty reputation earned through behaviour.

## Stage summary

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

