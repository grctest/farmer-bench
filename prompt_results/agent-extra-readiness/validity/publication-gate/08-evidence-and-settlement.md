# Stage 8 - Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that publication is
gated, or is the gate cosmetic?

## Evidence

- **source-verified:** the gate is not cosmetic for V1/V3/V6/V7/V9/V13. Each
  requires an independently recomputed value, and `validityReleaseReport`
  folds every result into `publishable` (gates.ts:595-604). The publication
  gate additionally requires `productionVerifiersSatisfied` and
  `validityEvidenceComplete` (publish-gate.ts:67-93).
- **source-verified:** a fixed-seed season is exactly what fills the
  verifiable sections: `runScriptedFarmYears`/dispatcher runs produce archives
  (V3), the exploit and dominance collectors run live harnesses (V6/V7), and
  `capabilityEnforcementReport` measures the live registry boundary (V9).
- **committed-artifact:** `lat.md/validity-evidence.md#Baselines` records that
  all three reference seeds are currently unprofitable (-23,045,970 /
  -27,508,202 / -16,597,981 cents). A losing year is still valid evidence:
  V5 requires a feasible 1,460-tick policy with finite NAV, not a profit.
- **source-verified gap:** V4/V5/V8 are supplied, not recomputed, so for those
  three the observable effect is a report field rather than a measured run.

## Settlement

Nothing in the validity layer mutates farm state (it is a leaf consumer per
`lat.md/architecture.md#Module layers`). The "settlement" of this audit is the
publish/no-publish verdict, and that verdict is backed by real recomputation for
six of the ten mandatory gates.

## Assessment

The gate changes a decision and is observable in `PublicationGateResult.reason`
and per-gate `evidence` strings. It is not cosmetic. It is partial: V4, V5 and
V8-waiver are self-attested.
