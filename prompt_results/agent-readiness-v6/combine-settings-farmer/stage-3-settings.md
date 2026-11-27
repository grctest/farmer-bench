# Stage 3: Settings

Pass cylinderConcaveMm, fanRpm, groundSpeedKph, rotorSpeedRpm and sieveOpeningMm to harvest_field; prove which helper live settlement consumes.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`harvest_field` (field-work.ts:343-350, `field_work/*`); handler `createHarvestWorkOrder` (registry-work-order-harvest.ts:93).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | field-work.ts:343-350 | source-verified | Partial — no inputSchema (V32-01) |
| Executed | registry-work-order-harvest.ts:312-345; crop-completion.ts:1873 | source-verified | Pass |
| Effective | crop-completion.ts:1886-1896 | source-verified | Pass |
| No double count | crop-completion.ts:2217; machinery-system.ts:1236 | source-verified | Pass |
| Observable | settings echoed on order | source-verified | Pass |
| Settled/durable | lot value dockage | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `harvest_field` (`*`) accepts the five settings plus snake aliases.
- **Registration and availability predicate:** Phase `*` with mature crop; work-order activation prerequisites.
- **Handler / dispatcher validation & normalization:** Dispatcher `validateToolArgs` returns ok when schema is undefined (tool-validation.ts:54-57); handler bounds-checks concave 0-30, fan 400-1500, ground speed 2-12 (registry-work-order-harvest.ts:354-395).
- **Engine mutation:** `combineLossFromSettings` supplies rotorLossPct and dockageCentsPerBu; `combineRotorLossPct`/`crackedGrainDockPct` in machinery-system.ts apply only to unflagged lots.
- **Scheduler / Night caller:** Completion then fleet Night pass; flagged lots skipped.
- **Persisted state and invariants:** `combineLossApplied` flag prevents a second haircut.
- **Observation / alert / recovery:** Bad settings reflected in loss fields on the order/lot.
- **Ledger / NAV settlement:** Dockage reaches lot value and sale cash.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V32-01 — see [findings-and-fixes.md](findings-and-fixes.md).
- V32-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
