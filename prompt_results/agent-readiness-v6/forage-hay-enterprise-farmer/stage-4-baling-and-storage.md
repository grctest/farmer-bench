# Stage 4 — Baling and storage

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `manage_forage action=schedule operation=bale_forage` resolves once. | src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries | source-verified | Pass |
| Reachable | Baling requires the `manage_forage` field plan, mature windrow and storage band capacity. | src/farmbench/tools/registry-work-orders.ts | source-verified | Pass |
| Executed | `applyForageWorkOrderCompletion` creates a provenance `ForageLotRecord` plus an ordinary `hay` inventory lot. | src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion | source-verified | Pass |
| Effective | Storage cost, quantity/value and spoilage are persisted; `advanceForageNight` synchronizes spoilage once per Night. | src/farmbench/engine/forage.ts#advanceForageNight | source-verified | Pass |
| Observable / recoverable | Failed bale gives actionable recovery notice; storage status published. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Unique lot ids; `assertForageState` bounds lots/windrows/tests at commit. | src/farmbench/engine/state/invariants-extra.ts#assertForageState | source-verified | Pass |
| Repeatable / economical | Second bale cycle available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
