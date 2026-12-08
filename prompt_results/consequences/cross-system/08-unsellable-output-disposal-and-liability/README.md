# Consequence audit — unsellable output disposal and liability

Scope: what happens to condemned, contaminated, spoiled, unsafe or otherwise unsellable output
and the liabilities attached to it, from an unsound lot or carcass through disposal, donation,
feed diversion, salvage and insurance to fines, standing and NAV.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat 2 and 3 not re-probed) |
| Ruleset | standard |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd |
| Perturbation / difficulty / stance | baseline / standard / pragmatist |
| Horizon | 365 days (730-day liability claims not re-probed) |

Runtime is **not re-probed**: no authorized fixed-seed dispatcher probe. Claims are
source-derived; no test, lint, typecheck, `lat check` or provider was run.

## Evidence classes

source-verified (file/symbol cited), committed-artifact (`lat.md` design text), runtime-probed
(none), historical (prior audits as leads only).

## Overall verdict

**Partially functional.**

- **Technical support: Partial.** The safety authority is shared and fail-closed: `UNSOUND_LOT_GRADES`
  blocks every outlet (`food-safety.ts:480-489`, `:547-580`), and `sharedOutletLotBlock` covers
  cash, donation, neighbour sale, insurance and water (`food-safety.ts:904`; callers
  `community.ts:294,423`, `insurance.ts:99`, `water-rights.ts:409`). Disposal is zero-value with
  a once-keyed posted cost (`disposeRefusedLot`, `food-safety.ts:660-720`;
  `disposeContaminatedEggs`, `:737`). Waste liability is charged and capped
  (`advanceWasteNightTick`, `waste-system.ts:443`, called from `lending-night.ts:181`;
  `WASTE_NIGHT_LIABILITY_CAP_CENTS = 50_000`, `:236`). Donation resets capacity while keeping
  history (`community.ts:341-357`). The remaining gap is that the flat disposal charge does not
  scale with lot size (F-01).
- **Economic result: Partial.** A condemned lot is written down at a real posted cost rather
  than minting cash, and unpaid fines become obligations, but the flat disposal fee can
  under-price the liability of a very large condemned lot.

## Enhancement pass

Verdict: **Partially functional -> Partially functional** (no severity change warranted; two
Medium findings added).

Counts: 1 confirmed, 0 corrected, 0 invalidated, 2 new.

- F-01 re-verified: `LOT_DISPOSAL_COST_CENTS = 2_500` is reused unchanged by postharvest and
  value-added processing.
- NEW-01: spill liability is stamped once per spill-year with `alreadyPostedCents: 0`, so the
  per-tick cap neither accrues the remainder within a year nor remembers what was posted in
  earlier years.
- NEW-02: `postEvasionFine` caps the fine at available cash and sets the permanent evasion
  marker on any partial payment, forgiving the remainder.

## Coverage caveats

- Dead-stock, spill, insurance and donation paths were traced to anchors, not executed.
- 730-day liability/standing claims and `realism_v1` seams were not re-probed.
- No disposal method, fine, claim code or donation id was invented; only symbols present in the
  tree are cited.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
