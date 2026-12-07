# Stage: resistance trajectory and sprayer changeover

Docs: `lat.md/precision-agronomy.md#Pest pressure`,
`lat.md/compliance-trade.md#Sprayer hygiene and changeover`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `manage_sprayer` (`tools/registry/sprayer-hygiene.ts`), `spray_field` |
| Reachable | Yes | spray order creation and hygiene tool |
| Executed | Yes | `resistanceStampAfterPass` in `crop-operations.ts:208`; `changeoverReason` in `registry-work-orders.ts:1864` |
| Effective | Yes | resistance rebuilt by `agronomy.fieldMoaResistance` (`agronomy.ts:617`) |
| Observable | Yes | status/scouting resistance readouts (`observe-alerts.ts:2148`) |
| Settled/durable | Yes | persisted work-order history; hygiene seam |
| Repeatable/economical | Yes | seeded |

## Per-stage trace

- **Same-mode resistance:** `RESISTANCE_SAME_MODE_TRIP` = 2
  (`application-constraints.ts:1794`); `resistanceFactorAfterSpray`
  (`:1805`) adds 0.1 per same-mode step past the trip, 0.15 per under-dose,
  0.05 for a tank-mix conflict. `resistanceStampAfterPass` (`:1842`) adds a
  0.06 per-pass accrual. The live authority is
  `agronomy.fieldMoaResistance` (`agronomy.ts:617`), which rebuilds from
  completed work in order and resets the streak at year boundaries; it feeds
  harvest quality (`agronomy.ts:1653`) and per-zone efficacy
  (`spatial-nutrients-spray-health.ts:861`).
- **Hypothetical calculator:** `pests.projectResistanceTrajectory`
  (`pests.ts:1192`) is a projection only, not settled state - the prompt's
  premise that it degrades efficacy is not how the loop works.
- **Changeover:** `changeoverReason` returns `UNCLEANED_CHANGEOVER` when the
  incoming product mode differs from the stored residue mode
  (`sprayer-hygiene.ts:276-289`). The gate is enforced in
  `createSprayWorkOrder` (`registry-work-orders.ts:1864-1867`) unless
  `uncleanOverride` is accepted. `spray_field` delegates to
  `createSprayWorkOrder` (`field-work.ts:443`), so it inherits the gate.
- **Cleaning:** `cleanSprayer` charges labour/water/disposal
  (`sprayer-hygiene.ts:589`).
- **Contamination:** `recordContamination` rolls a seeded 0.45 hit and a
  0.06-0.14 efficacy debit (`sprayer-hygiene.ts:296-309`); it runs at
  settlement only when `uncleanOverride === true` (`crop-operations.ts:1300`).
- **Source symbol:** `src/farmbench/engine/agronomy.ts#fieldMoaResistance`,
  `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason`.
- **Evidence class:** source-verified.
