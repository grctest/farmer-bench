# The skid loader — FarmBench individual-entity audit (2026-12-29)

Audit of the single catalog entity `skid_loader` ("Skid loader", loader, tier T1)
against the current `src/` tree for `prompts/plan-prompt/equipment-09-skid-loader.md`.
Re-derived source-first from the current code and `lat.md`; no runtime probe was
executed and no source, test, catalog or doc file was modified.

## Overall verdict

**Functional** (all six findings closed; targeted tests pass — no fixed-seed
dispatcher probe was run).

The skid loader is a real, catalogued, purchasable, construct-capable T1 loader
with live wear, service, breakdown, repair, refuel, lay-up, resale and auction
paths. The previously open gaps are closed: attachment bindings are detached on
both `sell_machine` and `settle_machine_auction` (F-01), overdue `tyres`
calibration raises fuel burn through `regimeFuelUplift` (F-02), `hire_contractor`
offers a `construct` service that restores structures with no owned loader
(F-03), auction-age constants and `repairDowntimeDays` match their published
values (F-04), multiple construct jobs are allowed up to a 40-point annual cap
(F-05), and an unowned `requiredAttachmentId` is refused at booking (F-06).
Regression coverage lives in
`tests/unit/entity-readiness/equipment-skid-loader-implementation.test.ts`
(14 pass).

- **Technical support**: implemented end to end for acquisition → configure →
  construct → repair → lay-up → resale, including the construction contractor
  fallback and attachment detach on sale. Verified by targeted engine/tool
  tests; dispatcher reachability is not claimed beyond those tests.
- **Economic viability**: not demonstrated as a standalone profit centre by
  source arithmetic. A new loader bought for 3,000,000¢ and flipped after a
  100-hour season realises ~2.02M¢ net (after the 25% appraisal haircut, 3%
  auction commission and 15,000¢ transport) plus ~68k¢ fuel. Its justification is
  avoiding failed-structure spoilage (+0.25 per failed bin/silo) and restoring
  fixed-asset condition/resale, not a positive resale spread. A fixed-seed
  365-day reconciliation was not run.

## Report contents

- [verification.md](verification.md) — method, anchors and evidence classes
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes,
  positive/negative regressions
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-work-enabled-compatibility.md](02-work-enabled-compatibility.md)
- [03-field-conditions.md](03-field-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity-refuel.md](05-operation-capacity-refuel.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-layup-cold-start.md](08-winter-layup-cold-start.md)
- [09-enterprise-interaction.md](09-enterprise-interaction.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Evidence classes

- `source-verified` — read directly from current `src/`.
- `committed-artifact` — not used for current status in this pass.
- `runtime-probed` — not used; no fixed-seed dispatcher probe was run.
- `historical` — prior report text, not relied on.

## Seed / scenario note

No fixed-seed runtime observation is cited. Where a seed, ruleset or horizon is
needed for arithmetic it is the standard 365-day, single-crop-year horizon; the
arithmetic is labelled source-derived and is not presented as a run result.

