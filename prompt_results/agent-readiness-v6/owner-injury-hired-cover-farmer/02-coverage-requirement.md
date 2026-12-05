# 107 Stage 2 — Coverage requirement

**Stage verdict: NOT FUNCTIONAL as an obligation (F107-01, High — still
open, confirmed).** The strategy's title promise — injury becomes a visible
hiring obligation — does not exist as a computed, quantified, actionable
object. What exists is a binary hint, a dead helper, and guidance that omits
the enabling tool precisely when no crew is hired.

## Evidence matrix

| Gate | Evidence | Exact symbol |
|---|---|---|
| Exposed | `requiredHiredCoverageShare(lifecycle) = 1 − ownerLaborFactor(lifecycle)` exists and is exported — **grep: zero non-test callers** (only `tests/unit/engine/owner-lifecycle.test.ts`). A helper without a live caller is not an implemented loop (prompt §3). | `owner-lifecycle.ts#requiredHiredCoverageShare`, `#ownerLaborFactor` |
| Reachable (partial) | Observation owner view inlines its own duplicate: `laborFactor = unavailable\|\|ill\|\|retired\|\|deceased ? 0 : 1`, `coverage = 1 − laborFactor`, hint text `cover {0\|100}% with hired hands`. For an ill owner at 50% severity the helper would say 50% cover; the hint says 100% — materially wrong quantity, and no headcount/hours/deadline. | `observe.ts` owner view (coverageHint) |
| Executed | Nothing consumes a coverage share: no scheduler demand, no deadline record, no obligation item. `upcomingObligationItems` includes wages payable once accrued, never prospective cover cost. | `finance/obligations-night.ts#upcomingObligationItems` (absence verified by grep for `requiredHiredCoverageShare`) |
| Effective | Pooled capacity does react (Stage 3) — hiring *works if the agent guesses it* — but the required share never translates into "hire N hands / M hours by day D". | `scheduler/capacity.ts#phaseCapacity` (crew-1 + owner multiplier) |
| Observable/recoverable | `ownerRecoveryGuidance` alternatives for a crew-less injured owner are `get_owner_status, rest_until_fit, end_day` — **`hire_worker` omitted**. Dispatcher `blockedAlternatives` repeats the same solo list. The enabling tool is discoverable only by browsing the registry. | `wellbeing-system.ts#ownerRecoveryGuidance`; `tools/tool-codes.ts#blockedAlternatives` |
| Settled/durable | No obligation is persisted, so nothing to settle or survive ticks; recovery day is published (`expectedRecoveryDay`) but not tied to a cover deadline. | — (absence) |
| Repeatable/economical | N/A until implemented; urgency premium (Stage 3) at least prices late hiring. | — |

## Trace (broken link)

Injury/illness seam → `ownerLaborFactor` (live in scheduler outcome and
tests) → **`requiredHiredCoverageShare` (dead)** → *(missing: obligation
record / observation field / enabling-tool hint)* → `hire_worker`.
The inline observation duplicate proves the intent was implemented twice
and wired nowhere authoritative.
