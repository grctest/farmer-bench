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
| Runtime probes | **None during the audit**; post-remediation targeted Bun tests executed (see [verification.md](verification.md)) |

## Verdict

**Fully functional** for the audited stem → bouquet/wreath/dried chain, with the
previously reported defects remediated and covered by targeted runtime tests. Economic viability is
**not established** because no fixed-seed 365-day run was executed.

- **Technical support**: the stem → bouquet/wreath/dried lot chain is exposed, wired through
  dispatcher → engine → Night → observation → ledger → invariants, and now settles on the flower
  direct outlets in kg, exposes packaging state, reads finished-good prices from the market
  catalog, stamps cold-holding shelf-life multipliers on finished goods, recovers from expired
  finished goods with the correct disposition tool, samples flower lots, and advertises
  `value_added_batch` only when a matching raw lot exists. Fractional processed kg is accepted by
  sale, consumption and state invariants so the flower bunch → kg conversion settles end to end.
- **Economic viability**: **not established.** No fixed-seed 365-day run was executed. Unit
  economics were derived from source constants only (see stage 8); generic reference profitability
  does not establish this persona.

## Findings at a glance (post-remediation)

| Id | Severity | Status | Summary |
|---|---|---|---|
| VA-11 | High | Implemented and verified | `sell_direct` on `florist_direct`/`flower_cull` now settles kg `processed_*` lots; raw-bunch cooling gate stays bunch-only |
| VA-04 | Medium | Implemented and verified | Packaging draws its cost from the `value_added_packaging` catalog row, is observable in batches and finished lots |
| VA-06 | Medium | Implemented and verified | `markets.json` carries `processed_goods` price rows; readers prefer catalog prices with register fallback |
| VA-12 | Medium | Implemented and verified | A cooled source stamps `coldHoldingStructureId` on the finished lot; `finishedShelfLifeMultiplier` reaches 1.5× |
| VA-13 | Low | Implemented and verified | `sell_direct` finished-good refusals name the correct recovery tools |
| VA-14 | Low | Implemented and verified | `dispose_expired_finished_good` accepts an effective-expiry lot before Night marks it spoiled |
| VA-15 | Low | Implemented and verified | `value_added_batch` availability requires a matching raw lot and its text matches |
| VA-16 | Low | Implemented and verified | `GRADE_DISCOUNTS` covers bouquet/wreath/dried; `expectedRevenueCents` applies the florist grade haircut |
| VA-17 | Low | Implemented and verified | `sample_lot` falls back to the florist programme for flower lots and reports traceability and quality |
| F-01 | Low | Implemented and verified | `detailedNavSync` is called by `get_nav_breakdown` and returns detailed per-lot lines |

Resolved items re-checked against current source and **not** re-reported: VA-05
(`getLotProvenance` resolves `processedFromLotId` to the raw bunch lot), AUD-03
(`buyerStandingBlock` runs before pricing in `sellFinishedGoodLot`), and AUD-02
(`floweringHeatGroup` routes both flower ids into `FLOWERING_HEAT_RULES`; the "still open" note
is stale).

## Pre-remediation snapshot (2026-12-29 audit)

Preserved original verdict and table. These statuses were true at audit time and are superseded by
the post-remediation section above.

**Partially functional** — source-verified only; runtime success was not claimed.

- **Technical support**: the stem → bouquet/wreath/dried lot chain was exposed, wired through
  dispatcher → engine → Night → observation → ledger → invariants, and the spoilage / lineage /
  sale gates existed in source. It was not fully functional because the intended flower direct
  outlets (`florist_direct`, `flower_cull`) could not settle the kg-denominated `processed_*` lots
  they were advertised to move, the finished-good cold-hold shelf-life multiplier was unreachable,
  packaging was a boolean label rather than state, and finished-good prices lived in-code with no
  catalog `processed_*` rows.
- **Economic viability**: **not established.** No fixed-seed 365-day run was executed.

### Pre-remediation findings table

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
  lead only. The original audit made no source changes; remediation changes are recorded in the
  "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md).
- Each stage records the public tool/action and its schema, registration/availability predicate,
  handler, engine mutation, scheduler/Night caller, persisted state and invariants,
  observation/alert, ledger/NAV settlement, and the exact source symbol.
- `lat.md/` docs read: all non-test Markdown directly under `lat.md/` plus `README.md` and
  `CHANGELOG.md`, focusing on `flowers.md`, `crop-operations.md`, `marketing-channels.md`,
  `enterprise-economics.md`, `compliance-trade.md`, `crops.md`, `finance.md`, `finance-night.md`,
  `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `invariants.md`, `scoring.md`,
  `validity.md`, `tools.md`, `lat.md` and `state-model.md`.
- No `plans/` or `deferred/` documents were read.
