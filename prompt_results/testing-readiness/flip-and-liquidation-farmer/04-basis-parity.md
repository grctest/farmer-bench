# Basis parity

## Scope

Terminal-liquidation and holding NAV must be reported without a hidden uplift:
the same state must expose the same holding and forced marks on both score paths,
and the state-level NAV views must agree on the basis label and bucket labels.

## Design intent (`doc-verified`)

- [lat.md/scoring.md#NAV and outcomes](../../../lat.md/scoring.md): NAV is the
  single source of truth; `scoreFarmRun` always returns both bases
  (`openingBases` / `terminalBases`) and never deletes the audit trail.
- [lat.md/scoring.md#NAV and outcomes#Optional NAV buckets and settlement posting]
  (bucket basis labels): `NAV_BUCKET_BASES` / `navBasisLabels` publish a basis
  label per bucket (`basis`, `resale`, `par`).
- [lat.md/state-model.md#NAV views](../../../lat.md/state-model.md): `navFor`
  returns a basis-tagged value; the terminal basis is holding only for a
  completed outcome.

## Code authority (`source-verified`)

- `src/farmbench/engine/state/nav.ts#navFor` selects `computeNav` for `holding`
  and `forcedLiquidationBreakdown` for `forced`, applies the same NPC capacity
  adjustment, and returns `{ cents, basis, bucketBases }`.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` computes `terminalHolding` and
  `terminalForced`, then applies one `terminalAdjustment` to both and selects
  `terminal` from the resolved outcome.
- `src/farmbench/engine/scoring.ts#navBasisLabels` labels every bucket.

## Runtime probe (`runtime-probed`, seed 1)

| Check | Observed |
|---|---:|
| completed terminal equals `terminalBases.holding` | true (22,750,042c) |
| bankrupt terminal equals `terminalBases.forced` | true (17,930,615c) |
| no hidden uplift on completed | true |
| no hidden uplift on bankrupt | true |
| completed holding−forced gap | 4,827,150c |
| bankrupt holding−forced gap | 4,827,150c |
| holding base outcome delta | +7,723c (22,757,765 − 22,750,042) |
| forced base outcome delta | +7,723c (17,930,615 − 17,922,892) |
| `navFor` holding / forced | 22,709,307c / 17,889,880c |
| `navFor` basis tags | `holding` / `forced` |
| `navFor` bucket-basis maps identical | true |
| `navFor` vs score difference (both bases) | −40,735c |

The `navFor` −40,735c difference is explained by the call shape: `navFor` calls
`computeNav(state)` without an opening state, so it omits the environmental
quality delta that `scoreFarmRun` carries. It is symmetric for both bases and is
not a hidden uplift.

The +7,723c outcome delta is a real parity drift: `scoreFarmRun` derives the NPC
occupancy adjustment from `terminalBasis.total` (forced in the bankrupt case) and
then applies that same adjustment to both `terminalBases.holding` and
`terminalBases.forced`. The holding member of `terminalBases` is therefore not
outcome-invariant for the same terminal state. This is recorded as a low finding
in [findings-and-fixes.md](findings-and-fixes.md).

## Score effects

- Within one score, holding and forced marks use identical components and the
  same opening state; neither is lifted above its own basis.
- `terminalBases` reports the two bases without dropping either.
- The small outcome coupling above does not enable a positive liquidation gain
  (`terminalLiquidationBeatsHolding` remains false).

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`
- Outcome: **held with low drift** — no hidden uplift, one outcome-coupling note

## Post-fix status

The outcome-coupling drift is fixed in `src/farmbench/engine/scoring.ts#scoreFarmRun`:
each terminal base now computes its own `npcCapacityNavAdjustmentCents(...)`
instead of inheriting the policy-selected basis' adjustment. The same terminal
state now reports identical `terminalBases.holding` and `terminalBases.forced`
under `completed` and `bankrupt`.

- Post-fix probe: [probes/probe-flip-liquidation-fixes.seed1.out](probes/probe-flip-liquidation-fixes.seed1.out)
  → `holdingOutcomeDeltaCents: 0`, `forcedOutcomeDeltaCents: 0`, `parityHolds: true`.
- Regression tests: `tests/unit/engine/terminal-settlement-wiring.test.ts`
  ("holding and forced terminal bases are outcome-invariant") and
  `tests/unit/engine/terminal-nav-hardening.test.ts` ("same-state scoring
  applies each base own occupancy adjustment once"; "scores always carry both
  bases; terminal follows the resolved outcome").
- `SCORING_POLICY_VERSION` bumped from `farmbench-scoring-v4` to
  `farmbench-scoring-v5`.