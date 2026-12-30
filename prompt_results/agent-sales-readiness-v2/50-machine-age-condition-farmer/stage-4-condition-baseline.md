# Stage 4 — Condition baseline

## Scope

`fullConditionValueCents` and `USED_MACHINE_CONDITION`: does the used baseline
stay stable as hours accrue?

## Verdict

**Yes — the full-condition basis is fixed and survives condition and hour
changes; the used baseline is live but gated behind tier certification.**

`fullConditionValueCents` (`src/farmbench/engine/machinery.ts#fullConditionValueCents`)
delegates to `assetFullConditionValueCents`, returning the stamped
`fullConditionValueCents` (or `fullResaleValueCents`) and otherwise deriving it
as `resaleValueCents × 100 / condition`.

- Every condition write goes through `withRecomputedResale`
  (`machinery.ts#withRecomputedResale`), which stamps the full-condition basis
  and recomputes `resaleValueCents` from it. The basis itself never moves.
- Seed-1 probe: `utility_tractor_75` (condition 65, 3,200 h) had
  `fullConditionValueCents = 2,769,231`; after a 20-point repair the basis was
  still `2,769,231` while `resaleValueCents` moved 337,500 → 441,346.

`USED_MACHINE_CONDITION = 58` (`machinery.ts#USED_MACHINE_CONDITION`) is live in
`buy_machine`: a used listing mints at `condition = 58`,
`engineHours = USED_MACHINE_ENGINE_HOURS (2000)`, and
`fullConditionValueCents = equipment.purchase_price_cents` (the new-price basis),
with `resaleValueCents` already set to the haircut/hours-depreciated quote. The
replay idempotency check also identifies used kit by
`condition === USED_MACHINE_CONDITION`.

Reachability caveat: `buy_machine` refused used purchases in the seed-1 probe
with `TIER_NOT_QUALIFIED` (machine tier gated by
`machineTierAllowedFor` → `manage_workforce` `certify` equipment training). The
used baseline therefore requires a prerequisite certification before an agent can
touch it.

## What works

- The basis is stable: repairs and wear scale resale from the same full-condition
  figure, so a damaged machine cannot "heal" its basis.
- `fullConditionValueCents` is reachable at the readout
  (`get_machinery_status`), in repair quotes, and at settlement.

## What is broken for an agent

- The used baseline is not reachable on day 1 without tier certification; a probe
  call fails with `TIER_NOT_QUALIFIED` and only points at
  `manage_workforce`/`certify`/`equipment_training` in `data`.
- `USED_MACHINE_CONDITION` is only stamped at purchase; a used machine bought at
  58 condition then wears below the baseline, which is expected.

## Fixes

- Surface the tier-certification requirement explicitly in the
  `TIER_NOT_QUALIFIED` `data` payload as an enabling tool action sequence (the
  code already returns `manage_workforce`/`certify`/`equipment_training`; make
  the observation row show `tierBlocked` so the agent sees it before calling).
- No change needed to the basis arithmetic.

## Evidence

| Claim | Evidence |
|---|---|
| Basis stable across a repair | `runtime-probed` (`--seed 1`) — 2,769,231 before and after |
| Condition write recomputes resale from the basis | `source-verified` — `withRecomputedResale` |
| `USED_MACHINE_CONDITION = 58` live on buy path | `source-verified` — `buy_machine` literals |
| Used purchase blocked by tier | `runtime-probed` (`--seed 1`, `TIER_NOT_QUALIFIED`) |
