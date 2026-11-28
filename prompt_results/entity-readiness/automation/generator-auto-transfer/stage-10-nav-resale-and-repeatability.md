# Stage 10 — NAV, resale and repeatability (`generator_auto_transfer`)

**Stage verdict:** partial — see findings. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| purchase posts equipment/cash once | automation-assets.ts#buyAutomationAsset | source-verified | pass |
| NAV uses a dedicated condition-marked automation bucket | scoring.ts#automationCapitalCents (line 220) | source-verified | pass |
| no double count with equipment/machinery buckets | scoring.ts#calcNav sums (lines 588-620) | source-verified | pass |
| no resale tool | src/farmbench/tools (no sell_automation) | source-verified | gap |
| second season persistence | state fields installedYearIndex/lastMaintenanceYearIndex | source-verified | pass |

## Complete trace

- **Capital:** 2,800,000c debited to `equipment` and credited to `cash` once at purchase; cash is recomputed from the ledger. [source-verified]
- **NAV:** `automationCapitalCents` adds `round(capitalCents * condition / 100)` into a separate `automation` bucket; 160,000c annual maintenance is a cash/utilities posting, not a second capital bucket. [source-verified]
- **Durability:** `installedYearIndex`, `conditionPct`, `lastMaintenanceYearIndex` and rule `assetId` are persisted fields and survive `runTick` invariant checks and a year boundary. [source-verified]
- **Resale gap:** no `sell_automation` action exists (finding A-F3). [source-verified]

## Findings on this stage

**A-F3 — [Low] No resale/liquidation tool for automation capital**

**Evidence (source-verified).** `scoring.ts#automationCapitalCents` (line 220) marks capital to condition into a dedicated `automation` NAV bucket, but no `sell_automation` action is registered anywhere in `src/farmbench/tools`. Capital is recoverable in NAV only, never as cash.

**Exact fix.** Add an engine-quoted `sell_automation` handler that debits cash and credits `equipment` at the condition-scaled residual and removes the asset record, or document automation as a sunk capital bucket in `lat.md/scheduler.md#Capital automation`.

**Regression — positive.** A serviced asset sold at 100% returns profile capital less an engine-derived commission and disappears from NAV.

**Regression — negative.** Selling a 0% asset returns the condition-scaled residual (0), or is refused with a specific code and posts nothing.


## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
