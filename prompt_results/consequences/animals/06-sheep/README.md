# Consequence audit — sheep

Scope: the catalog `sheep` flock (housing `pasture`, feed `sheep-mineral`, products
`lamb`/`wool`/`manure`, advertised 8–80 head), its lamb crop and wool clip, and only the
paddock, mineral, guardian-dog, buyer and processor paths strictly coupled to it.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3`) |
| Ruleset | `standard` |
| Opening scenario | standard diversified farm opening |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days (`730` for multi-year flock/parasite/wool memory) |
| Runtime | **not re-probed** (source-only audit; no dispatcher probe authorized) |

## Evidence classes

- **source-verified** — read directly in current `src/farmbench` source in this session.
- **committed-artifact** — stated by the committed `lat.md/` knowledge graph.
- **runtime-probed** — none in this run.
- **historical** — the prior run's report, used only as a lead and re-checked.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** The core sheep chains are implemented and
  source-verified: paddock grazing/rest with parasite load feeding herd intake, health and
  mortality (`grazing.ts#grazePaddock`, `livestock-husbandry.ts#parasiteLoadForHerd`,
  `livestock-tick.ts#advanceHerdForTick`); the care ledger and neglect readout
  (`care.ts#careStatus`); dose-dependent copper poisoning from cattle `mineral-mix`
  (`livestock-nutrition.ts#assessCopperPoisoning`, `#applyCopperPoisoning`); the annual
  graded wool clip (`livestock-husbandry.ts#applyWoolClip`); state-derived sheep carcass
  grades (`livestock-processing.ts#sheepCarcassGradeForHerd`); guardian/predation
  (`predation.ts`); and the single authoritative sale gate
  (`livestock-sale-gate.ts#livestockSaleGate`). Gaps remain in wool storage/incident
  consequences and in the ledger settlement of tool-path copper deaths
  (see `findings-and-fixes.md`).
- **Economic result: partially functional.** Wool and lamb settle from catalog base
  prices times persisted lot grades and welfare (`market-sale-paths.ts#gradeMultiplier`,
  `registry-livestock-sales.ts#sellLivestockProduct`); a dirty/aged clip is graded down at
  shearing. But the wool lot has no storage-quality aging, the wool price basis is
  provisional, and no post-shear degradation reaches the buyer, so wool economics are not
  fully closed.

## Coverage caveats

- `HerdState.id` values are dynamic; no herd, lamb or wool lot ids are invented in this
  audit. `WOOL-<yearIndex>-<herdId>` is described from the persisted writer
  (`applyWoolClip`), not fabricated.
- Per-head claims above the sentinel/detail caps (`FULL_INDIVIDUAL_TABLE_CAP` 2500,
  `SENTINEL_SAMPLE_CAP` 250, `COPPER_DOSING_PER_HEAD_CAP` 100) are bounded, not exercised.
- No runtime probe was authorized: 365/730-day outcomes, mortality and prices below are
  source-derived only and are labelled as such.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
  `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` named by the prompt do
  not exist in the committed tree; the current map files read were
  `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `grazing`-relevant
  sections of `land-water.md`/`scheduler.md`, `tool-catalog.md`, `tools.md`,
  `tool-plumbing.md` and `glossary.md`.

## Files

`gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`,
`causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
