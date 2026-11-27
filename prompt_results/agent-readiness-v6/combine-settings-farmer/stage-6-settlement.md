# Stage 6: Settlement

Trace loss-adjusted yield, test weight/grade, cracked-grain report, lot quantity/value, fuel/wear/repair ledger and NAV; compare outlets for cracked-grain reach.

**Stage verdict: Fully functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`harvestToInventory` (harvest.ts:547 → crop-completion.ts:2203), `computeNav` (scoring.ts).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Executed | crop-completion.ts:2203-2225; machinery-system.ts:1230-1248 | source-verified | Pass |
| Effective | dockageCentsPerUnit → lot value | source-verified | Pass |
| No double charge | combineLossApplied flag | source-verified | Pass |
| Settled/durable | ledger + invariants | source-verified | Pass source-side |
| Observable | get_inventory lot grade | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** Terminal NAV from `computeNav`/`scoreFarmRun`.
- **Registration and availability predicate:** Scoring engine-level, invoked at terminal lifecycle.
- **Handler / dispatcher validation & normalization:** No tool handler in this stage.
- **Engine mutation:** Lot quantity/value persisted with loss flag.
- **Scheduler / Night caller:** Fleet pass skips flagged lots.
- **Persisted state and invariants:** Ledger balanced; invariant checks pass source-side.
- **Observation / alert / recovery:** Lot readouts show grade and cracked dockage.
- **Ledger / NAV settlement:** No persona profitability claim.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V32-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
