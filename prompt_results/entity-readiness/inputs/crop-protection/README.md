# crop protection SKUs — FarmBench individual-entity readiness audit

Input: `crop protection SKUs` (Crop protection, catalog price). Prompt: `prompts/plan-prompt/input-08-crop-protection.md`.

Persona record (declared, source-derived): seed `1`, ruleset `realism_v1`, canonical `standard` opening, horizon 365 days / 4 phases / 1,460 ticks. No live provider, no fixed-seed dispatcher probe (no operator authorization); runtime behavior was **not re-probed**.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** Five catalog SKUs load with catalog price/units/provenance; `order_input` debits cash once and schedules inventory; `spray_field` → `createSprayWorkOrder` → `applySprayWorkOrder` is a live, state-mutating loop. Label PHI/REI/plant-back/buffer, annual cumulative rate, resistance, efficacy burn/carryover and inventory debit are all persisted. Residual gaps: the advertised `LABEL_RATE_EXCEEDED` rejection is not reachable through the advertised `rate_l_ac` argument (CP-1), expired stock can be self-overridden (CP-2), and the documented "standard" label policy has no producer in current source (CP-3).
- **Economic viability: not established.** No tests, harness, or dispatcher probe were run. Source-derived cost bounds only; see [stage-08](stage-08-profit-and-repeatability.md).

## Stage index (section 3)

One document per stage; each carries an evidence matrix and the full trace.

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity and catalog | fully functional | [stage-01](stage-01-identity-and-catalog.md) |
| 2 | Purchase and inventory | fully functional | [stage-02](stage-02-purchase-and-inventory.md) |
| 3 | Application mechanics | partially functional | [stage-03](stage-03-application-mechanics.md) |
| 4 | Best and worst use | fully functional | [stage-04](stage-04-best-and-worst-use.md) |
| 5 | Enterprise interaction | fully functional | [stage-05](stage-05-enterprise-interaction.md) |
| 6 | Observation and alerts | fully functional | [stage-06](stage-06-observation-and-alerts.md) |
| 7 | Failure modes and recovery | partially functional | [stage-07](stage-07-failure-modes-and-recovery.md) |
| 8 | Profit, invariants and repeatability | not verifiable | [stage-08](stage-08-profit-and-repeatability.md) |

Supporting: [stages.md](stages.md) (compact gate matrix) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md).

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 3 | CP-1, CP-2, CP-3 |
| Low | 1 | CP-4 |

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/crop_protection.json` — five SKUs: `herbicide-broadleaf`, `herbicide-grass`, `insecticide-generic`, `fungicide-generic`, `fungicide-blight`.
- `src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#loadProductCatalog`, `#parseProductCatalog`; `src/farmbench/catalog/schemas.ts#CROP_IDS`.
- `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS`, `#checkApplicationLabel`, `#annualRateWithinLabel`, `#carryoverPlantBackDays`, `#carryoverPlantBackMet`, `#LABEL_RATE_EXCEEDED`, `#labelRateExceeded`, `#resistanceFactorAfterSpray`.
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`spray_field`, order 15); `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `#applySprayWorkOrderCore`.
- `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `#checkStandardSprayBlocks`, `#BLOCKING_LABEL_REASONS`, `#STRICT_BLOCKING_LABEL_REASONS`.
- `src/farmbench/engine/community.ts#SPRAY_DRIFT_RISK_TOLERANCE`, `#driftComplaintRisk`; `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor`; `src/farmbench/tools/tool-codes.ts` code registries.
- `src/farmbench/tools/registry/w3-read-tools.ts#get_crop_protection_label`; `src/farmbench/engine/observe.ts#buildObservation`.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Resolved since prior audit (historical lead only)

The prior folder's findings were treated as leads. Checked against today's source:

- `LABEL_RATE_EXCEEDED` is now registered in both code registries (`tool-codes.ts` lines 669 and 908) — the "unregistered" half of prior PRO-1 is resolved; the rate-spelling bypass is only partially resolved (CP-1).
- `INCOMPLETE_TICKET` is now registered (`tool-codes.ts` lines 667 and 906) and emitted by `registry-work-orders.ts` lines 2098–2109 — prior PRO-2 resolved.
- Annual maximum rate is now enforced from persisted `field.sprayRateByProduct` (`crop-operations.ts` lines 1121–1125; `work-order-label-checks.ts` lines 155–156, 392, 459–460; `application-constraints.ts#annualRateWithinLabel`) — prior PRO-3 resolved.
- Live handlers remain single-sourced (`applySprayWorkOrder`, `createSprayWorkOrder`, `resistanceFactorAfterSpray`); spray residues/REI/plant-back/carryover survive settlement and inventory is debited — re-verified, not re-probed.
- New live authorities confirmed: `carryoverPlantBackDays`/`carryoverPlantBackMet` (planting gate, `field-work.ts` lines 321–360) and `SPRAY_DRIFT_RISK_TOLERANCE` (`community.ts` line 1033, consumed via `sprayDriftDecision` in `field-work.ts` lines 392–415).
- Prior PRO-6 (caller-overridable expiry) remains only partially addressed — see CP-2.
- Prior PRO-5 (economics not evidenced) remains — see CP-4.
