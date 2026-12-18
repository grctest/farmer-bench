# Stage 11 — Profit, invariants and repeatability

**Verdict: Not verifiable.** No fixed-seed 365-day season (or second season) was
executed, and the operator forbids runtime probes. Source-derived arithmetic can
establish a structural impossibility — there is no persisted PVY/blackleg
pressure and no settlement fold — but it cannot prove a dispatcher path succeeds
or establish entity profitability. Technical support and economics are reported
separately below.

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | `assertStateInvariants`, `scoreFarmRun`, `runTick` exported and reachable. |
| R | not re-probed | No public dispatcher run executed. |
| X | not re-probed | No tick/season replay; scheduler/Night traced statically only. |
| F | fail (entity) | No PVY/blackleg loss or cost in `settledValueFactor`/ledger (PP-02/PP-03/PP-06). |
| O | pass (generic) | Observations/alerts publish advisory figures only. |
| S | pass (generic) | Invariants/snapshots are generic; no entity-specific state to persist. |
| P | not verifiable | No fixed-seed 365-day run; no second season; no harness-fault check. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Tick | `src/farmbench/engine/tick.ts#runTick` 1–163 | source-verified | Four phases/day, 1,460 ticks; Night calls agronomy/Harvest paths statically traced. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` 4412 | source-verified | Advisory pest incident seam, not canonical state. |
| Score | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | NAV-based holding + forced-liquidation marks; no PVY/blackleg asset or liability term. |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Generic cash/inventory/NAV invariants; no pest-profile-specific invariant to assert. |
| Resistance carryover | `agronomy.ts#fieldMoaResistance` 623+ | source-verified | Same-mode streak resets at year boundary; persists in work orders across seasons. |
| Persona configuration | README.md of this report | source-verified | seed `1`, `realism_v1`, `standard` opening, 365-day horizon; declared not executed. |

## Technical-support result

**Partial, not demonstrated end-to-end.** The generic machinery a season would
need is live and source-verified: 365-day/4-phase clock (`tick.ts#runTick`),
seeded pressure drift (`agronomy.ts#pestPressureComponents`), spray work orders
with gate checks and resource activation, nightly resistance compounding
(`fieldMoaResistance`), harvest lot settlement and NAV scoring. None of it is
bound to `potato_pvy` or `potato_blackleg` (PP-02/PP-03). A fixed-seed season
could reach terminal state without harness faults for the *late-blight* potato
path, but there is no source evidence that a PVY/blackleg path is exercised at
all — so entity technical support is not demonstrated, and runtime was not
re-probed.

## Economic result

**Not established.** The following reconcile only on paper, and the reconciliation
shows a structural gap rather than profitability:

- Treatment cost: 3,800¢/acre (PVY) and 3,200¢/acre (blackleg) exist only as
  profile constants and advisory `pestTreatmentDecision` figures. The ledger
  charge for a potato fungicide spray is 4,200¢/acre (late blight) via
  `agronomy.ts#weedCompletionCharges` → `treatmentProfileForGuild` (PP-06).
- Loss saved/taken: PVY's 0.55 and blackleg's 0.50 efficacy and 0.30/0.28 max
  loss never reach `settledValueFactor`; `pestValueFactor` is 1 for disease
  profiles and `pestEconomics` is informational only (PP-03).
- Resistance carryover: chemistry-based compounding is live and persists across
  a year boundary, but is not attributed to either profile.
- Neither generic reference profitability nor a single seed can establish
  entity profitability, and no seed was run. Economic viability is therefore
  **not verifiable** for these two profiles.

## Repeatability

`profileForCropState` insertion order is deterministic, scouting history is
capped at 12 and sorted deterministically, degree-days/wetness helpers are
pure, and resistance resets at year boundaries — so the *generic* path is
repeatable by construction. The entity-specific path is not repeatable because
it does not exist: a second potato season would again settle late blight, not
PVY/blackleg. `assertStateInvariants` holds generically; there is no
PVY/blackleg state for it to check.

## Findings

- PP-02 / PP-03 / PP-06 (High/Medium) block any entity-level profit claim.
- No runtime success is claimed. See
  [findings-and-fixes.md](findings-and-fixes.md#findings-and-fixes) and
  [verification.md](verification.md).
