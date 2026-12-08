# Consequence audit 03 — chain reaction and cross-entity propagation

## Scope
Audits how one local failure travels through shared people, equipment, water, soil, air, neighbours,
storage and finance into a farm-wide loss. A coupling counts only when a persisted field at the source
is read by a live consumer at the target.

## Run identity
| Field | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | `standard` |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days (730 for next-season cascades); `realism_v1` for per-pen/zone/grid spread |

## Evidence classes
source-verified · committed-artifact · historical · **runtime-probed: none** (not re-probed).

## Overall verdict
**Partially functional (technical support); Fully functional (economic basis).**
The named coupling paths have real carriers and readers, but two hops rely on caller-supplied inputs
instead of persisted ids: premises distance for non-avian sale blocking, and the processor acceptance
booleans.

## Enhancement pass
Verdict unchanged: Partially functional (technical support) / Fully functional (economic basis).
Counts: 3 confirmed / 1 corrected / 0 invalidated / 0 new. F2 is downgraded Medium -> Low because the
authoritative sale gate runs before both processor-acceptance call sites; F1 was extended with the
caller-distance override (`01 NEW-01`). See `findings-and-fixes.md`.

## Technical-support result
- Verified chains: wet grain → bin/dryer/buyer (`wetHoldingHours` → `effectiveGradeForLot`); drift →
  neighbour standing → buyer terms (`recordDriftComplaint` → `communityTermsMultiplier`); burst pipe →
  irrigation gate (`applyBurstFromField` shared by feasibility and settlement); broken machine →
  capacity (`capacityResourcesForState`) → paused order → `autoResumeDecision` cancel with sunk cost.
- Gaps: F1 (zone distance); F2 downgraded to Low (processor helper drift, not an open bypass).

## Economic result
`postLedgerEntry` and the dual-basis `computeNav`/`forcedLiquidationNav` absorb each loss once;
drift chain persists a standing debit on the neighbour and prices buyer terms from that standing.

## Coverage caveats
- Implementation-map docs named by the contract (`agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md`, `navigation.md`) are absent from this checkout.
- No prior audit exists for this prompt id.
- Labour injury/illness propagation was not fully traced to a persisted worker injury marker in source read for this audit; recorded as a coverage gap in `verification.md`.
