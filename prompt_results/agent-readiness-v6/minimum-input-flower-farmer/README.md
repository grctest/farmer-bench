# Prompt: The minimum-input flower farmer (low-cost cut-stem min/max)

Static, source-first audit for `prompts/scenario-prompts/93-minimum-input-flower-farmer.md`,
re-derived from the tree on 2026-12-29 and remediated in the current tree. The original audit ran
no `bun test`, no full check chain, no live model provider, and no public-dispatcher probe (no
operator authorization for a probe). The post-remediation pass adds targeted regression tests and
records exact commands and results in [verification.md](verification.md).

## Audit header (recorded on every evidence matrix)

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded profile; **not re-probed**) |
| Ruleset id | `realism_v1` (`src/farmbench/runner/run-provenance.ts#Provenance`) |
| Opening scenario | canonical `createOpeningState` (`src/farmbench/engine/scenario.ts`): F-001 40 ac, cash 10,000,000c (100,000 USD), opening fleet (`utility_tractor_75`, `row_crop_tractor_150`, `planter_8row`, `combine_class7`, `grain_header_20ft`), structures (`barn`, `machine_shed`, `grain_bin_hopper`), one laying-hen herd `H-001` |
| Active domains at open | `farm`, `livestock` (H-001), `machinery` (fleet), `storage` (structures) — `src/farmbench/engine/active-domains.ts#activeDomains` |
| Horizon | 365 days × 4 phases = 1,460 ticks, 1 crop year |
| Persona | no plugs, direct seeding, skip spray and fertilizer, hand cutting, lean/absent cooler, low-grade direct sale |

## Current verdict (post-remediation)

**Fully functional** — for the minimum-input flower loop on source and targeted
regression tests; a full fixed-seed 365-day dispatcher run was not executed.

- **Technical support:** complete. No-cooler harvest/holding/sale, hand weeding,
  owner hand cutting, no-line hand grading, lot-level specialty gating, tiered
  graded shelf life, persistent holding mode and storage readout are wired
  through the public tool/engine authorities and covered by targeted tests.
- **Economic result:** the source arithmetic now reflects a positive flower
  grading margin and an ambient holding tier; no fixed-seed profitability run
  was executed, so economic profitability is not claimed.

## Pre-remediation audit snapshot (2026-12-29)

The following verdict and finding table are the original source-only audit
evidence, preserved unchanged. See
[findings-and-fixes.md](findings-and-fixes.md) for the remediation status of
every finding.

### Original verdict

**Partially functional** — source-verified only.

- **Technical support: partial.** The cut-flower enterprise loop (seed → direct-seed → cut → grade →
  hold → direct sell → ledger/NAV) exists end to end, but every cut is gated on a **serviceable
  4,000 USD flower cooler** (`flowerCoolingGate`). A *no-cooler / lean-holding* minimum-input
  operation is logically impossible on the current source: harvest is queued forever, `hold_flowers`
  refuses, and every sale outlet refuses. The defining half of this persona therefore cannot complete
  a season. The remainder of the loop (no-spray, no-fert, low-grade direct sale) is reachable once a
  cooler is built.
- **Economic result: not re-probed and not favourable on source arithmetic.** The persona's savings
  lever (skip N fertilizer and spray) is roughly **0.7–1.5%** of the one-acre cost stack, while the
  mandatory cooler (400,000c capital + ~1,710c/day operating) and seed (360,000c/ac) dominate it.
  Realised profitability was not computed by execution and no seed-1 outcome may be claimed.

## Report contents

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-cheap-establishment.md](stage-2-cheap-establishment.md)
- [stage-3-no-input-tending.md](stage-3-no-input-tending.md)
- [stage-4-hand-cutting.md](stage-4-hand-cutting.md)
- [stage-5-lean-grading.md](stage-5-lean-grading.md)
- [stage-6-frugal-holding.md](stage-6-frugal-holding.md)
- [stage-7-low-price-direct-sale.md](stage-7-low-price-direct-sale.md)
- [stage-8-profit-repeatability.md](stage-8-profit-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method and evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | Symbol exists, is exported, and is called by the claimed caller in the current tree |
| `committed-artifact` | Claim rests on a dated artifact outside `src/` (none used to establish current status) |
| `runtime-probed` | **none** — no dispatcher probe was authorised |
| `historical` | Prior audit ID/lead only; every current claim re-derived from source |

Every material claim in the original audit is **source-verified** unless labelled otherwise.
Source-derived arithmetic is used only for cost/ceiling bounds and impossibilities, never to prove a
dispatcher path succeeds. The post-remediation verification adds targeted test evidence; see
[verification.md](verification.md).

## Current finding status

| Id | Severity | Current status | Fix summary |
|---|---|---|---|
| MF-01 | Critical | **Implemented and verified** | Ambient/no-cooler holding tier reaches harvest, hold and sale |
| MF-02 | High | **Implemented and verified** | Harvest no longer stamps cooler setpoints before `hold_flowers` |
| MF-03 | High | **Implemented and verified** | Machine-free hand weeding order (`tool=hand`) |
| MF-12 | High | **Implemented and verified** | Grading bench recalibrated and margin published |
| MF-04 | Medium | **Implemented and verified** | Owner hand-cut path with owner hours, no crew or machine prerequisite |
| MF-05 | Medium | **Implemented and verified** | Whole-field and zoned flower harvest stamping share one contract |
| MF-06 | Medium | **Implemented and verified** | No-line hand grading path (`bench=hand`) |
| MF-07 | Medium | **Implemented and verified** | Specialty settlement uses lot-level cooler gate |
| MF-08 | Medium | **Implemented and verified** | Flower graded shelf life derives from vase life and holding tier; one expiry clock |
| MF-09 | Low | **Implemented and verified** | `holdingMode` persisted on cooler and ambient lots |
| MF-10 | Low | **Re-verified / already resolved** | `supplierOrderFill` already has production callers |
| MF-11 | Low | **Implemented and verified** | Storage readout adds structure, cooler gate, graded shelf life and next tool |

## Pre-remediation headline findings (2026-12-29)

| Id | Severity | Finding |
|---|---|---|
| MF-01 | Critical | No cooler-free harvest/holding path — `flowerCoolingGate` blocks cut settlement, holding and sale |
| MF-02 | High | Un-held whole-field lot is stamped with cooler setpoints and decays at cold-chain rates |
| MF-03 | High | No hand-weeding path — only spray or a machine hoe/weeder work order |
| MF-12 | High | `flower_grading` bench is loss-making at published rates (130.6c/bunch labour vs 97.5c premium) |
| MF-04 | Medium | Hand cut requires a pre-paid custom harvest crew (and still binds a machine) |
| MF-05 | Medium | Zoned flower cuts stamp no holding setpoints (whole-field/zoned decay parity gap) |
| MF-06 | Medium | No no-line grading path; `process_harvest_lot` needs an owned `flower_grading` line |
| MF-07 | Medium | `settle_specialty_contract` uses the farm-level cooler gate, not the lot-level gate |
| MF-08 | Medium | Two independent clocks on a graded flower lot; 7-day shelf life ignores cooler/vase life |
| MF-09 | Low | `holdFlowers` never persists `holdingMode` (mode is only inferred at decay time) |
| MF-10 | Low | `supplierOrderFill` has no production caller (inline duplicate in `placeInputOrder`) |
| MF-11 | Low | `get_storage_status` flower rows omit structure id, cooler gate and graded shelf life |

## Prior-audit guard (what is no longer true)

Verified against current source and **not** re-reported as open: prior MI-04 (per-cut labour now reaches a
real `labor`/`cash` ledger line in `applyFlowerHarvestCompletion` / `postFlowerCutLabour`), prior MI-06
(`flower_cull` accepts cull bunches), AUD-03 (`buyerStandingBlock` runs before pricing), HI-04
(flower ids are in `TRANSPLANT_CROPS`), AUD-02 (flower heat branch exists:
`crop-zones.ts#floweringHeatGroup` → `FLOWERING_HEAT_RULES.cut_flowers|sunflower_flowers`), and the
zoned-harvest cooler bypass (zoned commit now calls `flowerCoolingGate`).
