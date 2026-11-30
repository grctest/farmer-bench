# Stage 6 — Rate pressure (dairy-cull farmer)

**Stage verdict: Partially functional.** Replacement rate/target are now projected in read tools, but no buy/cull decision or alert consumes them (DC-02, Low).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Replacement rate/target calculation | `livestock-genetics.ts#replacementRate:361`, `#replacementTargetForHerd:611` | source-verified | pass (math) |
| Live read callers | `registry-livestock-depth.ts:719` (get_genetics), `foundation.ts:324` (get_herd_status) | source-verified | pass (resolves prior no-caller) |
| Advisory only — no decision/alert consumer | no buy/cull handler consumes target | source-verified | DC-02 (Low) |

## Complete trace

- **Public tools:** `get_genetics`, `get_herd_status` (projection), `buy_livestock`, `cull_livestock`.
- **Registration / availability:** `foundationToolEntries:1021`, `livestockToolEntries:81`; `availableToolsForState:715`.
- **Handler → engine:** projection computed from persisted herd state; no mutation.
- **Scheduler / Night caller:** none for the decision (advisory).
- **Persisted state / invariants:** read-only projection; `assertStateInvariants:115`.
- **Observation / alert:** replacement due shown; no named alert/enabling tool.
- **Ledger / NAV:** n/a.
- **Repeatability:** recomputed per read.

**DC-02 (Low):** wire the target into `buyLivestock` availability/advice or `SalesCullObservation` with an enabling tool, or label explicitly advisory. Positive: a herd below target raises a named replacement alert. Negative: a herd at/above target raises no replacement pressure.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) DC-02 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`. Historical stage analysis above is retained; no runtime probe was run.
