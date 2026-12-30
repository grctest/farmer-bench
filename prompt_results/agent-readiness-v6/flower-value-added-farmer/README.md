# The flower value-added farmer (bouquets, wreaths, dried stems)

Audit of FarmBench for the post-harvest / value-added flower persona in
`prompts/scenario-prompts/97-flower-value-added-farmer.md`, re-derived from current source on
2026-12-29.

## Audit header

| Field | Value |
|---|---|
| Seed | `1` (the fixed persona seed designated for a run; **not executed**) |
| Ruleset | `realism_v1` (the only ruleset; `resolveRunConfig` always returns it) |
| Opening scenario | `standard` (canonical opening; `CANONICAL_OPENING_ID`) |
| Opening active domains | `farm`, `livestock`, `machinery`, `storage` (`activeDomains` reads state presence; the standard opening carries a layer herd and machinery/structures) |
| Horizon | 365 days × 4 phases (M/A/E/N) + reflection |
| Evidence date | 2026-12-29 |
| Runtime probes | **None run** — no operator authorization was given, so no `bun test` and no fixed-seed dispatcher probe was executed. |

## Verdict

**Partially functional** — source-verified only; runtime success is not claimed.

- **Technical support**: the stem → bouquet/wreath/dried lot chain is exposed, wired through
  dispatcher → engine → Night → observation → ledger → invariants, and the spoilage / lineage /
  sale gates exist in source. It is **not** fully functional because the intended flower direct
  outlets (`florist_direct`, `flower_cull`) cannot settle the kg-denominated `processed_*` lots
  they are advertised to move, the finished-good cold-hold shelf-life multiplier is unreachable,
  packaging is a boolean label rather than state, and finished-good prices live in-code with no
  catalog `processed_*` rows.
- **Economic viability**: **not established.** No fixed-seed 365-day run was executed. Unit
  economics were derived from source constants only (see stage 8); generic reference profitability
  does not establish this persona.

## Findings at a glance

| Id | Severity | Status | Summary |
|---|---|---|---|
| VA-11 | High | Open | `sell_direct` on `florist_direct`/`flower_cull` rejects kg `processed_*` lots (unit gate reads channel `capacity_unit: bunch`) |
| VA-04 | Medium | Half-resolved | Packaging is a boolean + flat 3c/kg charge; no packaging state, catalog material or observation exposure |
| VA-06 | Medium | Open | `PROCESSING_LINES` sale prices are in-code with no catalog `processed_*` product rows |
| VA-12 | Medium | Open | Finished-good cold-chain `finishedShelfLifeMultiplier` unreachable (no public path stamps `storageStructureId` on a processed lot) |
| VA-13 | Low | Open | `sell_direct` finished-good refusal names the wrong `enablingTool` for `EXPIRED_PRODUCT` |
| VA-14 | Low | Open | Expired finished lot cannot be disposed until the Night pass marks `batch.spoiled` |
| VA-15 | Low | Open | `value_added_batch` profit opportunity requires text disagrees with its availability predicate |
| VA-16 | Low | Open | `GRADE_DISCOUNTS` lacks `bouquet`/`wreath`/`dried`; `get_value_added_status` `expectedRevenueCents` ignores the flower grade haircut |
| VA-17 | Low | Open | `sample_lot` is specialty-programme scoped and cannot sample a finished flower lot |
| F-01 | Low | Open | `src/farmbench/engine/state/nav.ts#detailedNavSync` has no production caller (tests only) |

Resolved items re-checked against current source and **not** re-reported: VA-05
(`getLotProvenance` resolves `processedFromLotId` to the raw bunch lot), AUD-03
(`buyerStandingBlock` runs before pricing in `sellFinishedGoodLot`), and AUD-02
(`floweringHeatGroup` routes both flower ids into `FLOWERING_HEAT_RULES`; the "still open" note
is stale).

## Evidence classes used

- **source-verified** — read directly in current `src/` and `lat.md/` (all claims in this pass).
- **committed-artifact** — a committed test or published artifact; cited only as supporting lead.
- **runtime-probed** — a fixed-seed dispatcher execution; **none in this pass**.
- **historical** — a prior audit finding or note; used as a lead only.

## Report contents

- [verification.md](verification.md) — anchor, schema and evidence checks with evidence classes
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact symbol fixes and regression scenarios
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-raw-stem-supply.md](stage-2-raw-stem-supply.md)
- [stage-3-capital-lines.md](stage-3-capital-lines.md)
- [stage-4-batching.md](stage-4-batching.md)
- [stage-5-shelf-life-packaging.md](stage-5-shelf-life-packaging.md)
- [stage-6-value-added-sales.md](stage-6-value-added-sales.md)
- [stage-7-spoilage-lineage.md](stage-7-spoilage-lineage.md)
- [stage-8-profit-repeatability.md](stage-8-profit-repeatability.md)

## Method

- Re-derived every claim from the current tree (source-first); prior audit text was treated as a
  lead only. No source, test, catalog, config or `lat.md/` file was modified.
- Each stage records the public tool/action and its schema, registration/availability predicate,
  handler, engine mutation, scheduler/Night caller, persisted state and invariants,
  observation/alert, ledger/NAV settlement, and the exact source symbol.
- `lat.md/` docs read: all non-test Markdown directly under `lat.md/` plus `README.md` and
  `CHANGELOG.md`, focusing on `flowers.md`, `crop-operations.md`, `marketing-channels.md`,
  `enterprise-economics.md`, `compliance-trade.md`, `crops.md`, `finance.md`, `finance-night.md`,
  `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `invariants.md`, `scoring.md`,
  `validity.md`, `tools.md`, `lat.md` and `state-model.md`.
- No `plans/` or `deferred/` documents were read.
