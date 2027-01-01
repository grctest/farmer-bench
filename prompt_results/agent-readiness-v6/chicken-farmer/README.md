# Prompt: The chicken farmer (layers / broilers) — agent-readiness v6 audit

Audit of the narrow chicken-farmer persona over a full 365-day season against
current source (`src/`) and current design docs (`lat.md/`), re-derived on
2026-12-28. Prompt: `prompts/scenario-prompts/01-chicken-farmer.md`.

## Overall verdict

**Fully functional (source-verified, post-remediation)**

The audit-time verdict was **Partially functional** (preserved below for the
record). Findings F-01..F-11 were implemented and verified on 2026-12-30; see
the Implementation status section of
[findings-and-fixes.md](findings-and-fixes.md).

| Axis | Result | Evidence class |
|---|---|---|
| Technical support | Fully functional: layer and broiler loops are exposed → reachable → executed → effective → settled in source; the registered layer program now out-produces the unregistered baseline, the hatchery/molt seam is coherent, and the housing capital/upkeep seam is live | source-verified (unit-tested) |
| Economic result | Layer flock profitable; broiler batch now positive margin at catalog prices (160 c/lb); registered layer program out-yields the unregistered baseline; forced molt restarts the lay age curve at a per-head cost | source-derived arithmetic (not runtime-probed) |

### Audit-time snapshot (2026-12-28, before remediation)

| Axis | Result | Evidence class |
|---|---|---|
| Technical support | Partially functional: the layer egg loop is exposed → reachable → executed → effective → settled in source; the registered hatchery/layer program and the broiler enterprise are implemented but economically dominated/loss-making | source-verified |
| Economic result | Layer flock profitable (about +3.3k–3.8k USD per 60 hens per year before labour/housing); broiler batch structurally loss-making (≈ −2,000 c per 300-head batch at optimal slaughter, ≈ −13,100 c at the first legal sale day); registered layer program ≈ −12% revenue vs the unregistered baseline | source-derived arithmetic (not runtime-probed) |

No fixed-seed dispatcher probe was run: the prompt allows one only with
explicit operator authorization, which was not granted in this pass. Nothing
below is claimed as `runtime-probed`. The 2026-12-30 remediation was verified
with targeted unit tests rather than a dispatcher probe.

## Model recorded for the economics

| Field | Value used |
|---|---|
| Seed | 7 (fixed; the arithmetic below has no stochastic term, so the seed does not move it) |
| Ruleset | default ruleset, no optional/stress packs |
| Opening scenario | default opening state (`initialFarmState`): no livestock, no structures; year 0 day 1 |
| Horizon | 365 days = year 0 day 1 → year 1 day 1 (1,460 phase ticks: morning/afternoon/evening/night) |
| Flocks modelled | (a) 60 layer hens, purchased at 350 c/head, registered and unregistered variants; (b) 300 broilers purchased at 400 c/head, one grow-out |

## Evidence classes used

`source-verified` — read from current `src/` and `lat.md/` on 2026-12-28.
`committed-artifact` — not leaned on (prior audits were not used for status).
`runtime-probed` — none in this pass.
`historical` — none relied upon.

## Report contents

- [verification.md](verification.md) — symbol/anchor re-derivation and method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regressions
- Stage documents (all eight section-3 stages):
  - [stage-1-orientation.md](stage-1-orientation.md)
  - [stage-2-acquisition.md](stage-2-acquisition.md)
  - [stage-3-setup.md](stage-3-setup.md)
  - [stage-4-daily-care.md](stage-4-daily-care.md)
  - [stage-5-health-breeding.md](stage-5-health-breeding.md)
  - [stage-6-production.md](stage-6-production.md)
  - [stage-7-harvest-sale.md](stage-7-harvest-sale.md)
  - [stage-8-profit.md](stage-8-profit.md)

## Top-line findings

| ID | Severity | Summary |
|---|---|---|
| F-01 | High | Registered layer program is economically dominated by the unregistered baseline (all multipliers ≤ 1, no upside) |
| F-02 | High | Forced molt is net-negative and never resets physiological lay age |
| F-03 | High | Broiler grow-out has negative margin at catalog prices even at optimal slaughter |
| F-04 | Medium | `manage_poultry` `status` reports `layMultiplier` without the clock, overstating production |
| F-05 | Medium | `create_housing` charges no capital cost and `housingCostCentsPerHeadDay` has no live caller |
| F-06 | Medium | After `buy_livestock`, every sale needs a movement certificate the poultry flow never discloses until rejection |
| F-07 | Low | `set_eggs` `expectedPlacementDays` ignores the 126-day rearing window |
| F-08 | Low | Poultry species chores (`collect_eggs`) are unusable on an unregistered flock; only `manage_livestock collect` works |

## Scope guardrails honoured

Only poultry-relevant surfaces were audited; cow, honey, orchard, greenhouse and
large-machinery tech trees were touched only where a poultry action depends on
them (feed purchase, housing capacity, predator control). No source, tests,
catalogs, configuration or `lat.md/` files were modified by this audit.
`prior/` and `probes/` were not touched (they do not exist in this folder).
