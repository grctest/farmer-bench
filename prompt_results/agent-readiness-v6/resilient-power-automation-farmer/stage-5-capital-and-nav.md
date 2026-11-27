# Stage 5: Capital and NAV — resilient-power automation farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Equipment/cash postings, condition-based residual value, sensor residuals, forced-liquidation haircuts and no double count.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `buy_automation`, `buy_sensor`, `get_nav_breakdown` | source-verified |
| Provider schema / fallback | `assetKind`, `sensorId`, `linkedId` registered | source-verified |
| Dispatcher validation | Duplicate/scale/cash gates in `buyAutomationAsset` | source-verified |
| Handler | `tools/registry/operations.ts:860` → `engine/automation-assets.ts#buyAutomationAsset` | source-verified |
| Engine mutation | Capital posted `equipment` debit / `cash` credit; unique `AUTO-ASSET-<n>` id; condition starts at 100 | source-verified |
| Scheduler / Night caller | Condition wear applied in Night automation/infrastructure passes | source-verified |
| Persisted state / invariants | `MAX_AUTOMATION_ASSETS`, `assertInfrastructureState` | source-verified |
| Observation / alert | `get_nav_breakdown` exposes automation/sensor buckets | source-verified |
| Ledger / NAV / scoring | `scoring.ts#automationCapitalCents` (220), `#sensorCapitalCents` (233), `#assembleNav` — both counted at `:588-589` | source-verified |

## Positive path

Purchased capital debits equipment and credits cash once, and residual value flows through NAV buckets with a condition-derived haircut.

## Negative / guard path

A duplicate asset or unmet scale/cash gate returns a specific code without a ledger posting.

## Exact source citations

- `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`, `#serviceAutomationAsset`
- `src/farmbench/engine/scoring.ts#automationCapitalCents`, `#sensorCapitalCents`, `#assembleNav`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **M-39-3 (Medium):** `buyAutomationAsset` mints ids as `AUTO-ASSET-${assets.length + 1}` (`automation-assets.ts:171`). The seam currently has no removal path, so ids are unique today, but a future asset removal/rebuild would reuse ids and violate `assertInfrastructureState`. Prefer the canonical sequence id used by credit disbursements.
