# Stage 4 — Copper assessment and consequence (mineral farmer)

**Stage verdict: Partially functional.** Sheep × cattle-mineral dosing books toxicity, head loss, vet cost and withdrawal; `capped` is disclosed, but read and commit paths compute separately (MN-02).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Copper poisoning assessment and application | `assessCopperPoisoning:503`, `applyCopperPoisoning:681` (`livestock-nutrition.ts`) | source-verified | pass |
| 100-head attribution cap with `capped` disclosure | `COPPER_DOSING_PER_HEAD_CAP:86`, `applyCopperPoisoning:723,786`, `followups.ts:750` | source-verified | pass (partially resolves prior) |
| Read-only `assess_copper_risk` vs commit re-call | `assessCopperRisk:615` at `followups.ts:1159`; `assessCopperPoisoning` at `:672` | source-verified | MN-02 (Low) |
| Withdrawal days / vet cost / head loss | `COPPER_TOXICITY_WITHDRAWAL_DAYS:75`, `applyCopperPoisoning:681` | source-verified | pass |

## Complete trace

- **Public tools:** `assess_copper_risk` (read), `manage_livestock action=minerals` (commit).
- **Registration / availability predicate:** `w3ReadToolEntries:654` (read), `livestockToolEntries:81` (commit); `availableToolsForState:715`.
- **Handler → engine:** read calls `assessCopperRisk:1159`; commit calls `assessCopperPoisoning:672` then `applyCopperPoisoning:681`.
- **Scheduler / Night caller:** Night withdrawal clock `withdrawalTicksRemaining:66`.
- **Persisted state / invariants:** treatment/withdrawal records, capped stamping; `assertLivestock`.
- **Observation / alert:** risk readout and `capped` in commit data.
- **Ledger / NAV:** vet cost posts; head loss changes NAV.
- **Repeatability:** second dose re-assesses.

**MN-02 (Low):** compute once in the handler and pass the same object to both read and commit, or return a stable `assessmentId`. Positive: read risk and committed outcome agree on poisoned/head/vet cost. Negative: changing one path cannot silently diverge from the other.
