# Stage: drift, REI, labels and rinsate

Docs: `lat.md/compliance-trade.md#Application label checks`,
`#Documents and label constraints`, `#Sprayer hygiene and changeover`,
`lat.md/community-welfare.md#Community standing`,
`lat.md/crop-operations.md`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `spray_field`, `hire_contractor` (spraying), `manage_sprayer` |
| Reachable | Yes | all registered |
| Executed | Yes for owned spray | `createSprayWorkOrder` -> `applySprayLabelChecks` (`registry-work-orders.ts:2087`) |
| Effective | **Partial** | contractor spray skips label/REI/buffer checks (F-11-01) |
| Observable | Yes | observation label readout, drift notices |
| Settled/durable | Yes | notices + standing |
| Repeatable/economical | Yes | seeded detection roll |

## Per-stage trace

- **Label gate (owned):** `checkApplicationLabel`
  (`application-constraints.ts:521`) is the single authority; rate
  (`LABEL_RATE_EXCEEDED`), duplicate product (`DUPLICATE_SPRAY`, 7-day
  window), stage (`stageAllowed`), buffer (`bufferMet`), REI
  (`reiUntilTickFromHours`) and wind (`DRIFT_MIN_WIND_MPH`) feed it.
  `applySprayLabelChecks` is called by `createSprayWorkOrder`.
- **Drift/complaints:** `applySprayDriftComplaints`
  (`crop-interventions.ts:342`) computes seeded exposure geometry per
  neighbour and files complaints with a `crop_damage`/drift kind; it is
  called from `applySprayWorkOrderCore` (`crop-operations.ts:1190`).
- **REI:** `reiEntryOutcome` (`crop-interventions.ts:455`);
  `REI_OVERRIDE_MODES` admits only `blocked`/`supervisor_override`.
- **Rinsate:** `disposeRinsate` (`sprayer-hygiene.ts:699`) charges
  `RINSATE_DISPOSAL_COST_CENTS` for both legal and illegal paths; illegal
  adds a seeded detection roll and `ILLEGAL_RINSATE_FINE_CENTS` on detection,
  and leaves the residue in place. Legal clears the residue.
- **Contractor spray:** `hire-contractor.ts:981-1043` only requires a
  `productId` and a positive rate, then calls `applySprayWorkOrder` directly.
  It never calls `checkApplicationLabel`, the changeover gate, the
  threshold block, or the duplicate-spray check.
- **Source symbol:** `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`,
  `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`,
  `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate`.
- **Evidence class:** source-verified.
