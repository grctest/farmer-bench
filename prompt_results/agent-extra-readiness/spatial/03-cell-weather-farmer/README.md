# Cell-weather farmer — agent-readiness audit

**Lens:** the live per-cell weather path (`cellDelta` → `cellWeatherInputs`) driving grid-tick
water, thermal and hail state, and whether that path is **exposed, reachable and functional**
for an AI agent running a `realism_v1` 365-day season through the public tool surface.

**Persona:** an agent driving field operations at a fixed seed (`--seed 1`) with no live model
provider. Per the operator constraint, **no fixed-seed dispatcher/script probe was run** in this
re-audit; runtime behaviour was **not re-probed**. All findings below are **source-verified**
using current file/symbol evidence and live-caller chains. Determinism claims are static
(`core/rng.ts#uniform` is stateless and key-addressed), not observed at runtime.

## Verdict

**READY-WITH-GAPS.** The path is real: the tick computes the seeded cell delta inline, writes it
into moisture, GDD/thermal and physical-quality rasters, closes quality into the canonical
`gridQuality` seam, and that quality multiplies harvest yield/value. The gaps are mostly on the
agent-facing and fidelity sides: an unused `standard` override can bypass the delta, the
agent-facing grid read is empty during interactive phases, per-cell GDD never advances crop
development, and hail/drift fidelity has several provisional simplifications.

## Severity counts

| Severity | Count |
|---|---|
| Medium | 3 |
| Low | 6 |
| High / Critical | 0 |

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked findings and exact fixes,
including a **Resolved since prior audit** section.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_grid_status` is exposed and reachable; its per-cell quality fields are empty during the agent's phases. |
| 2 | Seeded cell delta | [02-seeded-cell-delta.md](02-seeded-cell-delta.md) | Pure, stateless, seed/day/chunk/cell-addressed (source-verified; not re-probed). |
| 3 | Live tick wiring | [03-live-tick-wiring.md](03-live-tick-wiring.md) | `updateDirtyChunks` calls `cellDelta` inline and writes moisture/GDD/running-day channels. |
| 4 | Thermal and hail | [04-thermal-and-hail.md](04-thermal-and-hail.md) | Temp delta → GDD/thermal quality; swath debits physical quality; per-cell GDD dead-ends for development. |
| 5 | Hail swath | [05-hail-swath.md](05-hail-swath.md) | Seeded contiguous column band; live probability collapsed to 0/1. |
| 6 | Helper wiring | [06-helper-wiring.md](06-helper-wiring.md) | `cellWeatherInputs` is live; `standardCellWeatherFor` is advisory-only with no caller. |
| 7 | Crop and spray outcome | [07-crop-and-spray-outcome.md](07-crop-and-spray-outcome.md) | Closed quality reaches harvest; `driftExposure01` only reduces same-cell deposit. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | `qDay` settles through `gridQualityFactorFor`; agent cannot read the deltas. |

## Evidence labels

- **source-verified** — read in this checkout; includes the live-caller chain.
- **committed-artifact** — committed doc/catalog/authority-map claim.
- **runtime-probed** — executed here (none; probes were explicitly forbidden).
- **historical** — prior report in this folder, used only as a lead.

## Scope guardrails honoured

Farmer home life / succession ignored; no climate catalog, work-window or marketing audit except
where per-cell weather touches them; grid behaviour considered only for fields carrying both a
grid ref and zones (`spatial-realism.md#Grid truth`, `grid-tick.ts#gridTickEnabled`).
