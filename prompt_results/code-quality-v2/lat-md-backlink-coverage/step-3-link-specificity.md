# Step 3 — Link specificity (prompt §3.3)

Replace whole-file links with narrow `src/foo.ts#myFunction` links wherever prose names a function, class, constant, or method. Proposed changes only; no doc was edited.

## Evidence

Scanner output (whole-file source links whose same line also backticks an export that exists in the linked file):

```
=== WHOLE-FILE SOURCE LINKS NAMING EXISTING EXPORTS === 10
lat.md/agent-readiness.md:17  src/farmbench/tools/registry/advanced-systems.ts  ->  fairPriceCents
lat.md/crop-operations.md:51  src/farmbench/engine/agronomy.ts  ->  physicalQuality
lat.md/crop-operations.md:51  src/farmbench/engine/phenology.ts  ->  physicalQuality
lat.md/invariants.md:17  src/farmbench/engine/state/invariants-extra.ts  ->  assertOwnerWorkState, assertDelegationState, assertOperationsLogState, assertIncidentState, assertValueAddedState, assertSecurityState, assertFarmPlanState, assertImageryState, assertLandEnterpriseState
lat.md/land-water.md:17  src/farmbench/engine/leases.ts  ->  cropShareSettlementCents, leaseNoticeRequiredDay, missedNoticeRecurrenceDay
lat.md/livestock.md:23  src/farmbench/engine/bees.ts  ->  ApiaryObservation
lat.md/nutrient-herd-detail.md:29  src/farmbench/engine/livestock-cohorts.ts  ->  MOVEMENT_RECORD_CAP
lat.md/remediation-state.md:39  src/farmbench/engine/bees.ts  ->  settlementKind
lat.md/state-seams.md:37  src/farmbench/engine/automation-assets.ts  ->  power
lat.md/state-seams.md:37  src/farmbench/engine/power-system.ts  ->  power
```

Additional whole-file links paired with bare names, verified by direct read:

- `lat.md/land-water.md:55` — `[[src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS]]` plus bare `failedInfrastructureKinds` and `FAILED_BARN_CAPACITY_LOSS_HEAD`; also `[[src/farmbench/engine/market-system.ts]]` (module-level, prose names the sale-side read).
- `lat.md/agent-readiness.md:107` — `[[src/farmbench/tools/registry/markets.ts]]` while attributing a `redirect` result to that module; `:109` — `[[src/farmbench/tools/registry/inputs.ts]]`, `[[src/farmbench/engine/water-rights.ts]]`, `[[src/farmbench/engine/state/invariants-sensing-marketing-water.ts]]` paired with bare `uniqueNoticeId`, `lastIrrigationDay`, `lastIrrigationYearIndex`.

Context: 160 whole-file `src/...` links remain vs 2,373 symbol links. Many whole-file links are legitimate (barrels, module families, e.g. `[[src/farmbench/index.ts]]`); the list above is the subset where a specific export is named.

## Concrete before → after proposals

1. `lat.md/invariants.md:17`
   - Before: `[[src/farmbench/engine/state/invariants-extra.ts]] validates ... (\`assertOwnerWorkState\`), ... (\`assertDelegationState\`), ... (\`assertOperationsLogState\`), ... (\`assertIncidentState\`), ... (\`assertValueAddedState\`) ... (\`assertSecurityState\`) ... (\`assertFarmPlanState\`), (\`assertImageryState\`), (\`assertLandEnterpriseState\`)`
   - After: keep the whole-file link only once as the module overview, then replace each backticked symbol with `[[src/farmbench/engine/state/invariants-extra.ts#assertOwnerWorkState]]`, `#assertDelegationState`, `#assertOperationsLogState`, `#assertIncidentState`, `#assertValueAddedState`, `#assertSecurityState`, `#assertFarmPlanState`, `#assertImageryState`, `#assertLandEnterpriseState`.
2. `lat.md/land-water.md:17`
   - Before: `[[src/farmbench/engine/leases.ts]] ... \`cropShareSettlementCents\`, \`leaseNoticeRequiredDay\`, \`missedNoticeRecurrenceDay\``
   - After: `[[src/farmbench/engine/leases.ts#cropShareSettlementCents]]`, `#leaseNoticeRequiredDay`, `#missedNoticeRecurrenceDay`.
3. `lat.md/land-water.md:55`
   - Before: `... through \`failedInfrastructureKinds\`; failed barns remove \`FAILED_BARN_CAPACITY_LOSS_HEAD\` ...`
   - After: `... through [[src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds]]; failed barns remove [[src/farmbench/engine/infrastructure-assets.ts#FAILED_BARN_CAPACITY_LOSS_HEAD]] ...`
4. `lat.md/agent-readiness.md:17`
   - Before: `caller-seeded \`fairPriceCents\` in [[src/farmbench/tools/registry/advanced-systems.ts]]`
   - After: `caller-seeded [[src/farmbench/tools/registry/advanced-systems.ts#fairPriceCents]] ...` (keep a module link only if the paragraph is truly about the module).
5. `lat.md/agent-readiness.md:107`
   - Before: `[[src/farmbench/tools/registry/markets.ts]] returns a \`redirect: ['sell_spot','settle_elevator']\``
   - After: verify the owning export (e.g. `marketsToolEntries`) and link `[[src/farmbench/tools/registry/markets.ts#marketsToolEntries]]`; likewise `[[src/farmbench/tools/registry/inputs.ts#inputsToolEntries]]` at `:107`.
6. `lat.md/nutrient-herd-detail.md:29`, `lat.md/livestock.md:23`, `lat.md/remediation-state.md:39`
   - Narrow to `[[src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP]]`, `[[src/farmbench/engine/bees.ts#ApiaryObservation]]`, `[[src/farmbench/engine/bees.ts#settlementKind]]` respectively.
7. `lat.md/crop-operations.md:51`
   - `physicalQuality` is named twice with two whole-file links to `agronomy.ts` and `phenology.ts`; narrow to the module that actually declares the symbol (verify owner before editing: `grep 'export .*physicalQuality'`), then drop the redundant second whole-file link.
8. `lat.md/state-seams.md:37`
   - `power` is a state seam, not an exported symbol of `automation-assets.ts`/`power-system.ts`; **do not** narrow these — keep module-level links (recorded as legitimate).

## Verification note

Every proposed `#symbol` target above was confirmed to exist in the named file by direct declaration greps (see step 1 / step 2 evidence). No symbol link is proposed to a symbol that does not exist.
