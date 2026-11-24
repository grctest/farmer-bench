# Feed-hazard auditor farmer — agentic readiness audit (v4)

## Scope

One narrow strategy over a 365-day season on the public tool surface: a feed-safety screener whose edge is refusal — flagging dangerous rations and contaminated lots before health cuts, condition drift and mortality compound. Ration optimisation, breeding, health programmes and marketing strategy are out of scope except where a hazard decision changes settlement.

This is a **fresh current-state re-analysis**. v3 `feed-hazard-auditor-farmer/` was read in full (README, seven stages, findings-and-fixes), with `CHANGELOG.md` and `lat.md/agent-readiness.md` (V3 findings remediation and Post-v2/Final passes) consulted to identify applied fixes. Every cited symbol was re-opened; the night hazard-lot trigger, observation assay fields and feed-time hazard path were re-verified with source reads and a seed-1 probe.

## Method

1. Read prompt 77 and all seven v3 stage docs; preserved stage filenames and re-derived each finding.
2. Verified source changes after v3: the night lot loop now triggers on persisted wet-holding/moisture/spoilage/copper-mismatch state (`src/farmbench/engine/livestock-tick.ts:895-923`), the observation context now surfaces `moisturePct`/`mycotoxinRiskIndex`/`wetHoldingHours` per lot (`src/farmbench/engine/observe-views.ts:290-370`), health/mortality effects are applied (`livestock-tick.ts:1011-1014,1033-1035`), and `failedStorageSpoilageFactor` now has a sale-side caller (`src/farmbench/engine/market-system.ts:283`).
3. Seed-1 probes through `createRun({ seed: '1' })` → `createSession` → `invokeTool` plus direct pure-engine calls (no provider) confirmed `feedHazard('cattle-grain', 600)` → `Unknown ingredient` while `feedHazard('moldy grain', 600)` → hazardous, and that the exported `manage_livestock` schema now exposes `moldRisk`. Probes are under `/tmp/opencode/v4-probe2.ts` and `v4-probe.ts`. The 730-day notice count and the 365-day screen-vs-hazard NAV comparison were **not re-executed**; those items are source-verified plus the current published baseline.

## Fresh bottom line

**Now FIXED / materially improved.** The dead night trigger is largely closed: `livestock-tick.ts:895-923` now downgrades a hazardous active lot from persisted moisture, wet-holding, spoilage or sheep+`mineral-mix` state and posts a deduplicated `FEED_HAZARD_LOT` notice, with graded health and mortality effects. Observation now surfaces lot moisture/mycotoxin/wet-holding fields (`observe-views.ts:290-370`), partially closing the pre-feed visibility gap. The sale-side spoilage helper has a live caller (`market-system.ts:283`).

**Still open.** The pure `feedHazard` table still knows only four legacy ingredient strings (probe: catalog SKU `cattle-grain` → `Unknown ingredient`). `get_inventory` still returns the raw lot projection, so an agent relying on it alone sees no hazard flag. Feed-time health cuts still require the hidden `moldRisk` caller flag. There is no quarantine/hold/dispose tool, no health term in tick mortality, no persistent condition offset, no storage inspection action, and reserve quality is still a price-per-kg proxy. Neither seed-1 strategy can be profitable at the published floor (−478,835 c on seed 1).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| FH-1 | High | still-open (partial) | Observation now surfaces lot assays; `get_inventory` projection and default herd view still omit hazard flags |
| FH-2 | High | FIXED (residual) | Night downgrade now triggers on persisted lot state; pure `feedHazard` still legacy-string-only |
| FH-3 | High | still-open | Health cut still requires hidden `moldRisk` caller flag at feed time |
| FH-4 | High | still-open (partial) | Hazard health/mortality effects now applied; no NAV hazard bucket or screen-vs-hazard A/B re-run |
| FH-5 | High | still-open (partial) | Hazard mortality added, but tick mortality still has no health term and condition is recomputed from weight |
| FH-6 | High | still-open | No feed-lot quarantine/hold/dispose/replace tool |
| FH-7 | Medium | still-open (partial) | Spoilage helper now called at sale; still no pre-feed mycotoxin warning; citation path drift |
| FH-8 | High | still-open (improved) | Seed-1 baseline −478,835 c; no profitability floor for screening |
| FH-9 | Medium | still-open | `manage_storage` has no status/inspection action |
| FH-10 | Medium | still-open | Reserve quality still a price-per-kg proxy with no assay input |

## Document map

| Stage | Document |
|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Triggering | [stage-2-triggering.md](stage-2-triggering.md) |
| 3. Health cuts | [stage-3-health-cuts.md](stage-3-health-cuts.md) |
| 4. Condition | [stage-4-condition.md](stage-4-condition.md) |
| 5. Quarantine | [stage-5-quarantine.md](stage-5-quarantine.md) |
| 6. Mycotoxin path | [stage-6-mycotoxin-path.md](stage-6-mycotoxin-path.md) |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) |
| Ranked findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Severity legend

- **High** — blocks a correct/profitable screening year or corrupts a hazard/health/economic mechanic. **Medium** — dead mechanic, missing decision info or citation drift.
- Status relative to v3, re-derived against current source: FIXED / still-open / NEW / REGRESSED.
