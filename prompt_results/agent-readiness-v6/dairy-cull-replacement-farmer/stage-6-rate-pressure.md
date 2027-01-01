# Stage 6 — Rate pressure

> **Post-remediation status (2026-12-31):** DC-11 is implemented and verified — `get_herd_status` and `get_genetics` document replacement pressure as advisory. The audit below is retained as the pre-remediation snapshot.

Trace the replacement-rate/target calculations and determine whether they drive
real decisions or only advice; balance turnover cost against lost production
and empty-stall time.

Evidence class: `source-verified`. Runtime: not re-probed.

## Calculation

- `livestock-genetics.ts#replacementRate` (`:360`):
  `round4(cullRate + mortalityRate − growthRate)`, each bounded 0..1.
- `DEFAULT_REPLACEMENT_RATES` (`:19`): `beef_cow_calf 0.15`, `dairy_cow 0.30`,
  `sheep 0.20`, `swine 0.40`.
- `livestock-genetics.ts#replacementTargetForHerd` (`:611`):
  `replacementTargetHead = min(head, round(head × rate))`;
  `replacementDue = replacementTargetHead > 0`.

For a 100-cow dairy herd with no caller rates: rate 0.30, target 30 head, due
true. `replacementDue` is simply `target > 0`, so it is true for any non-empty
herd of a species with a non-zero default rate and is not a threshold signal.

## Callers (live-loop check)

`rg replacementTargetForHerd` over `src/farmbench` (excluding tests) finds:

- `tools/registry/foundation.ts:504` — `get_herd_status` answer field
  `replacement`.
- `tools/livestock/registry-livestock-depth.ts:971` — `get_genetics` answer
  fields `replacementRate`, `replacementTargetHead`, `replacementDue`.
- internal `replacementRate` calls in `replacementPressureView` (`:677`) and
  `replacementTargetForHerd` (`:622`).

No Night pass, scheduler, cull handler, `buy_livestock` path or scoring path
reads `replacementTargetForHerd`. `replacementPressureView` has no tool caller
outside the read surface.

`DC-02` status: the prompt's prior "no live caller" is **resolved** — the
symbol has live read callers. The residual advisory concern is **Low (F4)**:
replacement pressure is advice printed in two reads, not a driver of any
production decision. An agent must itself implement the cadence (cull on value,
buy replacements from its own plan).

## Balancing cost against lost production

Source-derived (no runtime):
- A cow at 30 % turnover default means 30 replacements per 100 cows per year,
  i.e. a cull-and-buy cycle every ~12 days for a 100-head herd if spread evenly.
- Empty-stall cost is real in this model: a culled cow returns to average herd
  head immediately, and milk production is computed from `herd.head` and
  `lactationDay`. Buying a replacement into the same herd row adds head at the
  herd's persisted lactation day; an open heifer contributes 0 until Night
  advances `lactationDay` to 1, then follows the Wood curve.
- Lost production from overholding past dry-off (`lactationDay >= 245`, should
  dry off): milk falls to 0 by day 305 while feed (~22 kg/day at 30 c/kg = 660
  c/day) continues. The engine prices this loss through `shouldDryOff` and
  `dryOffEconomics` (refuses dry-off before 200 days).
- Turnover cost is the replacement purchase price (200,000 c/head) plus starter
  feed, minus the cull receipt and the marginal milk value of the replaced
  cow. At calibrated values the per-cow-cycle arithmetic is positive (stage 7).

## Gate verdicts

| Gate | Result |
|---|---|
| Exposed | pass — `replacement` in `get_herd_status`, `replacement*` in `get_genetics` |
| Reachable | pass — both reads phase `*` |
| Executed | n/a (pure calculation) |
| Effective | **advice only** — no production caller (DC-02 residual, Low) |
| Observable | pass — numbers published |
| Settled / durable | n/a |
| Repeatable | pass — deterministic from state |

