# Stage 11: Failure modes and recovery

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe was performed).

The engine refusals are specific and non-destructive, and no failure mints inventory or cash. The purchase-path failure (AF-C1) has no recovery inside the advertised schema, and two stale-link cases go quiet.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Every failure is returned as a tool code from the same single registration. |
| Reachable | PARTIAL | All refusal branches are reachable at the engine level; the missing-`linkedId` branch is the *only* reachable branch for an agent that follows the provider schema. |
| Executed | PASS | Each branch returns before mutating, or returns the unchanged input state. |
| Effective | PASS | Codes are distinct: `VALIDATION_ERROR`, `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `PRECONDITION_FAILED` (wrapping `ALREADY_INSTALLED` or `NO_REPAIR_NEEDED`), `UNKNOWN_ID`, `UNKNOWN_PRODUCT`. |
| Observable and recoverable | PARTIAL | Refusal payloads carry `reason`, `capitalCents`, `minScale`, `scaleBasis`, `currentScale` and an enabling tool for `ALREADY_INSTALLED`. Missing: a recovery hint for `INSUFFICIENT_FUNDS`, any recovery for the schema-blocked purchase, and an advisory for a stale herd link. |
| Settled and durable | PASS | No refusal posts a ledger entry or changes state; `buyAutomationAsset` mutates only after all gates. |
| Repeatable and economical | PASS (safety) | A duplicate purchase is refused; a failed rule/asset path leaves condition intact. |

## Failure matrix

| Failure | Where | Result | Non-destructive? | Recovery path |
|---|---|---|---|---|
| Scale not met | automation-assets.ts 170–172 | `SCALE_NOT_MET` + `currentScale` | yes | Grow the linked herd to 40 head. |
| Record cap | 173–175 | `RECORD_CAP_EXCEEDED` | yes | Sell an asset (`sell_automation`). |
| Insufficient cash | 176–178 | `INSUFFICIENT_FUNDS` | yes | Borrow/sell; no enabling tool is named. |
| Missing feeder link | 155–157 | `VALIDATION_ERROR` | yes | **None expressible**: `linkedId` is absent from the provider schema (AF-C1). |
| Duplicate | 162–169 → `PRECONDITION_FAILED` at the tool | `reason: ALREADY_INSTALLED`, `enablingTool: get_automation_status` | yes | Inspect status; link a different herd for a second unit. |
| Unbound rule | automation.ts 749–767 | `no_execution_seam` + advisory | yes (notice only) | Buy/bind an asset; `set_automation` cannot express `assetId` (AF-M4). |
| No power | 768–783 | `power_unavailable` + notice | yes | Refuel or buy generator; `report_grid_outage` is unusable (AF-H1). |
| Worn out | automation-assets.ts 330–339, 247–257 | excluded from `assetForRule`; no execution | yes | `service_automation`. |
| Failed Night effect | automation-effects.ts 105–211 | no-op note, no wear | yes | Restock feed, release held lots, re-link. |
| Stale herd link | automation-effects.ts 119–121 | no notes, no advisory, `applied: false` | yes | Not announced (AF-L1). |
| Duplicate sale / worn sale | automation-assets.ts 552–564 | `UNKNOWN_ID` / `PRECONDITION_FAILED` | yes | Service then sell. |

## Entity-specific checks from the prompt

- Each rejection is specific, non-destructive and leaves an actionable path: mostly yes; the purchase schema block and the stale link are the exceptions.
- No failed automation mints inventory or cash: `autoFeed` only moves value from lots to reserve; every other failure returns the input state; no automation effect creates cash. The only cash movements are charges (maintenance, labour, fuel, repairs) and the sale proceeds, which are balanced by asset removal.

## Findings

- **AF-C1 (Critical)**, **AF-H1 (High)**, **AF-M4 (Medium)**, **AF-L1 (Low)**, **AF-L4 (Low)** all manifest here as recovery gaps.

Back to the [pack index](README.md).
