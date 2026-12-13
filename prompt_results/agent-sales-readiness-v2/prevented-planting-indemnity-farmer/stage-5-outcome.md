# Stage 5 - Outcome

Does a fixed-seed year show one real cash posting while an unfiled or duplicate notice pays
nothing?

- Probe command (intended): `bun run farmbench smoke --seed 1`, file a prevented-planting
  claim while a corn stand exists elsewhere on the farm, settle it at Night, then replay.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only). Ledger legs below are read from
  the posting code.

## Source symbols inspected

- `src/farmbench/engine/insurance-engine.ts#preventedPlantingAcresBlock` :655-678,
  `#settleDuePreventedPlanting` :681-827.
- `src/farmbench/tools/registry/insurance.ts:810-892` (filing gate and acre pools).
- `src/farmbench/engine/finance/lending-night.ts:116` - Night caller.

## Verdict: dead end

Works:

- The settlement posts exactly one balanced entry (cash debit / `other_income` credit) per
  claim identity, drops a duplicate, and re-checks that the claimed crop acres are still
  unplanted before paying (`insurance-engine.ts:727-827`).
- An unfiled claim cannot settle: a scheduled item with no persisted acre marker is
  dropped with `PREVENTED_PLANTING_CLAIM_MISSING` (:733-768).

Broken (F69-01):

- `preventedPlantingAcresBlock` scans **every field on the farm** for a stand of the crop and
  the whole harvest log for harvested acres of the crop (`insurance-engine.ts:663-677`).
  Any single acre of corn anywhere blocks a corn prevented-planting claim - at filing
  (`insurance.ts:810-827`) and again at settlement (:728-742). A diversified farm that
  plants any of the insured crop can never collect prevented planting, even for a field
  that was genuinely unplantable, and the tool exposes no per-field or per-acreage scope.
- Exact-day settlement (`item.dueDay === clock.day`, :685-691) has no overdue catch-up: if
  the Night pass does not run on the filing day, the item is stranded forever (F69-06).

Fix: scope the planted/harvested check to the policy's fields or the claimed acreage (or
subtract already-planted acres from the pool), and settle overdue items rather than only
same-day ones.

Findings: F69-01, F69-06.
