# Stage 3 - Acceptance

Re-audit, source-verified; no runtime probe was run.

## What works

- `registry-apiary-contracts.ts#manageApiaryContracts` accept branch (lines
  346-579) regenerates offers, finds the offer (or returns `STALE_OFFER` with
  `freshOfferId`), refuses `observationOnly` and same-year windows that already
  started (`POLLINATION_WINDOW_ELAPSED`, lines 399-413 - this closes the old
  stage-4 gap), validates `hiveCount` (positive, <= `maxHives`), selects live
  unreserved colonies, checks the 25% deposit against cash, persists an
  `ApiaryPollinationContract` with fee, colony ids, window, risk, coverage and
  direction, and posts the once-keyed deposit (lines 520-551).
- `activePollinationContractColonyIds` reserves the colonies for the window,
  so harvest and the farm-wide honey pool exclude them
  (`bees.ts` lines 749-765; `registry-apiary-harvest.ts` line 93).
- `invariants-livestock.ts#assertApiaryContracts` validates the contract shape,
  that accepted contracts carry no settlement data, and same-year acceptance
  predates the window.

## Gaps for an agent

- **Free hive relocation.** Acceptance writes `fieldId` into each colony's seam
  (lines 505-519) with no stand plan, move cost, `hiveMoveStress` or chore
  labour - bypassing the paid `place`/`reposition` path (H1).
- **Seam bound and clobbering.** The push is not bounded to 40, and
  `cancel_contract` deletes the whole seam, losing `siteKind`, `standPlanId`
  and extraction/storage capacity (M6).
- **One contract per year** is enforced indirectly by rolling offers to the
  next year, not by a clear rejection (M9); a next-year contract cannot be
  cancelled before its year and never settles in a one-year run (H3).
- **Colony selection is arbitrary** (`slice(0, hiveCount)`) (L1).
- **`hiveCount` is not in the published tool schema** even though acceptance
  requires it (M8).
- `DUPLICATE_YEAR` means different things in different branches (year cap vs
  deposit already posted), so the agent cannot tell which rejection applies
  (M9).

## Fix

Move seam briefing out of acceptance: require a briefed, paid hive move (or an
already-seamed colony) and reject otherwise. Bound seam writes, preserve seam
fields on cancel, document the per-year contract policy, and expose
`hiveCount` in the tool schema.
