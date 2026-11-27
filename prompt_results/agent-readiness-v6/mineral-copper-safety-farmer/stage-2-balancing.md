# Stage 2 — Balancing (fully functional)

`manage_livestock action=minerals` debits a bounded inventory lot, applies a state-derived balancing dose and posts copper consequences; caller clear-lists are ignored.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manageLivestockFollowups` (`tools/livestock/registry-livestock-followups.ts`), aliases `mineral`/`mineral_supplement`/`supplement_minerals`, `manageLivestock` (`registry-livestock.ts`) |
| Reachable | Pass | source-verified | livestock domain, inventory lot required |
| Executed | Pass | source-verified | lot product must be `mineral-mix`/`sheep-mineral`, unit `kg`; `quantityKg` finite, >0 and <= lot quantity |
| Effective | Pass | source-verified | `supplementMinerals` debits inventory/credits herd cover and +0.5 health; `mineralBalancingDose` clears at most one oldest flag |
| Observable | Pass | source-verified | returns `clearedFlags`, `deficiencyFlags`, `mineralStatus`, `balance`, `outcome`, `warning` |
| Settled | Pass | source-verified | inventory value prorated; chain-audit evidence recorded |
| Repeatable | Pass | source-verified | deterministic |

## Trace

Handler at `registry-livestock-followups.ts:610-745`: the caller `clearDeficiencies` is collected into `ignoredClearDeficiencies` and reported as ignored; `supplementMinerals` and `mineralBalancingDose` decide the actual clearance. Night `applyMineralTick` (`livestock-nutrition.ts:109`, caller `livestock-tick.ts:294`) consumes reserves and works flags down.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Invalid lots/quantities rejected | source-verified | `registry-livestock-followups.ts:610-636` |
| Caller clear flags ignored | source-verified | :650-660, :730-735 |

No finding at this stage. No runtime probe.
