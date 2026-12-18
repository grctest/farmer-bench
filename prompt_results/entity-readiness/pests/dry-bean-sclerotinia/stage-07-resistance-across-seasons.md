# Stage 7 — Resistance across seasons

Verdict: **fully functional** (source-verified; no runtime probe).

Persona: seed `1`, `realism_v1`, canonical opening, 365-day horizon.

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `resistanceFactorAfterSpray`, `fieldMoaResistance`, `projectResistanceTrajectory` exported |
| Reachable | pass | field resistance read on every agronomy tick and by scouting/status tools |
| Executed | pass | `fieldMoaResistance` rebuilds from completed work orders and feeds `fieldPestQuality` efficacy |
| Effective | pass | higher same-mode resistance lowers the post-spray quality reset (`agronomy.ts` lines 1076–1085) |
| Observable / recoverable | pass | `scout_field` publishes resistance via `sprayResistanceDecision`; `observe-alerts.ts` publishes resistance alerts |
| Settled / durable | pass | prior-year resistance carried by `priorYearSpraysByMode`; invariants bound factor 0..1 |
| Repeatable / economical | pass (static) | same-mode streak resets at year boundaries, accumulated factor persists |

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| `RESISTANCE_SAME_MODE_TRIP = 2` | `application-constraints.ts#RESISTANCE_SAME_MODE_TRIP` line 1774 | source-verified |
| `RESISTANCE_UNDERDOSE_INCREMENT = 0.15` | `application-constraints.ts` line 1777 | source-verified |
| +0.05 tank-mix conflict | `application-constraints.ts#resistanceFactorAfterSpray` line 1804 | source-verified |
| Same-mode streak trip ≥2 | `resistanceFactorAfterSpray` lines 1801–1803 (`0.1 × (streak − trip + 1)`) | source-verified |
| Live in `agronomy.ts` | `fieldMoaResistance` lines 623–732 calls `resistanceFactorAfterSpray` at 669 and 720; consumed at `agronomy.ts:1713` in `fieldPestQuality` | source-verified |
| Live in `spatial-nutrients-spray-health.ts` | line 860 calls `resistanceFactorAfterSpray` | source-verified |
| Prior-year carry persists, streak resets | `fieldMoaResistance` lines 628–675 (`priorYearSpraysByMode`, per-year `lastPriorMode`/`priorStreak` reset at year change) | source-verified |
| Advisory trajectory has no caller | `grep projectResistanceTrajectory` → only its own definition | source-verified |
| Invariant bound | `state/invariants.ts` lines 714–716 rejects resistance outside [0,1] | source-verified |

## Complete trace

- **Public tool / action & schema:** `scout_field`, `get_field_status`, and the
  `field-work-resistance.ts#sprayResistanceDecision` read path; no direct
  "set resistance" mutation exists (correct — resistance is derived from work).
- **Registration & availability:** resistance helpers are engine exports; advisory
  reads are spread into `scout_field` and field status.
- **Handler:** completed spray orders carry `effectData` with product id and
  tank-mix flags; `sprayModeOfAction`/`sprayResistanceFlags` derive the mode and
  under-dose/conflict flags from state/product catalog (not caller labels).
- **Engine mutation:** resistance is recomputed (not stored as a mutable scalar) —
  it is a pure fold over persisted completed work orders, hence durable by replay.
- **Scheduler / Night caller:** agronomy tick calls `fieldMoaResistance` each pass;
  Night stamps nothing extra.
- **Persisted state / invariants:** persisted work orders; `assertStateInvariants`
  bounds the derived factor.
- **Observation / alert:** `observe-alerts.ts:2555` and `:4010` publish resistance
  readouts/alerts.
- **Ledger / NAV:** resistance lowers post-spray efficacy, which can lower realized
  yield/quality and thus lot value and NAV — no separate posting.
- **Exact symbols:** `engine/application-constraints.ts#resistanceFactorAfterSpray`,
  `#RESISTANCE_SAME_MODE_TRIP`, `#RESISTANCE_UNDERDOSE_INCREMENT`;
  `engine/agronomy.ts#fieldMoaResistance`; `engine/pests.ts#projectResistanceTrajectory`
  (advisory only).

## Findings referenced

- None. This stage does not re-report the advisory-only `projectResistanceTrajectory`
  (DBS-05 covers the advisory family generally).
