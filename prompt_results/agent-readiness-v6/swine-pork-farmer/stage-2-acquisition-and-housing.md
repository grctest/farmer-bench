# Stage 2 — Acquisition and housing

Audit frame: `--seed 1` (recorded, not executed) · `standard` · `herd` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`buy_livestock(species=swine)`, `order_input` for feed/minerals, `create_housing`/`move_herd` where confinement capacity applies; catalog head limits, arrival movements and housing activation.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `buy_livestock` registered once via livestock entries; schema admits species and head quantity. | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified | Pass |
| Reachable | Purchase requires sufficient cash and an active livestock domain; aliases normalized before validation. | `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified | Pass |
| Executed | Dispatcher routes to the real handler; purchase appends a herd with an arrival record. | `src/farmbench/runner/dispatcher.ts#invokeTool`; `registry-livestock-sales.ts#buyLivestock` | source-verified | Pass |
| Effective | Head count, species and arrival standstill are persisted; housing capacity gates confinement. | `src/farmbench/engine/housing.ts#checkHousingCapacity`; `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` | source-verified | Pass |
| Observable / recoverable | Insufficient cash/head returns a specific rejection without state mutation. | `registry-livestock-sales.ts#buyLivestock` | source-verified | Pass |
| Settled / durable | Capital/cost posting balanced once; inventory/cash in NAV via scoring. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified | Pass |
| Repeatable / economical | Second purchase path structurally available; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `buy_livestock` (species, head count, optional housing id); `order_input` (feed/minerals); `create_housing`, `move_herd` where capacity requires them.
- **Registration / availability predicate:** single registry entry; `availableToolsForState` requires active livestock/structures domains; phase M/A/E.
- **Handler:** `buyLivestock` validates catalog species and cash, creates the herd record with arrival day.
- **Engine mutation:** herd appended; cash debited; arrival standstill and housing occupancy recorded.
- **Scheduler / Night caller:** arrival movement does not require a work order for acquisition itself; housing activation is read by the next tick.
- **Persisted state / invariants:** `assertLivestock` validates head/capacity and duplicate ids after mutation.
- **Observation / alert:** herd status reflects new head; arrival notice names next enabling tool.
- **Ledger / NAV / settlement:** purchase cost posted once; herd value enters NAV.

## Positive path

Buy a swine cohort into available housing; herd status shows head, species and arrival standstill; feed tools become reachable.

## Negative / guard path

Buying beyond cash or catalog head limit returns a typed rejection; no herd or ledger mutation occurs.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
