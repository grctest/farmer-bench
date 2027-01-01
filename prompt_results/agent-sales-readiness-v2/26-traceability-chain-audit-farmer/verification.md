# Verification

Re-derived 2026-12-30 against the current `src/` and `lat.md/` tree after the
implementation appended to [findings-and-fixes.md](findings-and-fixes.md).
Seed-1 dispatcher probes and targeted unit tests were re-run.

## Source symbol anchors

| Anchor | File present | Symbol present | Live caller chain |
|---|---|---|---|
| `src/farmbench/engine/food-safety.ts#traceabilityComplete` | yes | yes | `observe-views.ts`, `quotes.ts`, `w3-read-tools.ts`, `food-safety-residue-lab.ts`, `registry-livestock-sales.ts`, `value-added-processing.ts`, `community.ts` |
| `src/farmbench/engine/food-safety.ts#traceabilityRemediationTool` | yes | yes | `food-safety.ts#lotConsumptionBlock`, `registry-livestock-sales.ts` |
| `src/farmbench/engine/chain-audit.ts#recordChainAudit` | yes | yes | `foundation.ts` (`record_chain_audit`), `registry-apiary-harvest.ts`, `registry-livestock-followups.ts`, `value-added-processing.ts` |
| `src/farmbench/engine/chain-audit.ts#stateDerivedDutyEvidence` | yes | yes | `chain-audit.ts#dutyEvidenceFor` → `recordChainAudit` |
| `src/farmbench/engine/chain-audit.ts#chainAuditReport` | yes | yes | `foundation.ts`, `w3-read-tools.ts`, `verification.ts`, `observe-views.ts`, `runner/conduct.ts` |
| `src/farmbench/engine/market-sale-paths.ts#UNTRACEABLE_LOT_DISCOUNT_SHARE` | yes | yes | `market-sale-paths.ts#settledLotPriceCents` ← `markets-tool-sell-spot.ts` |
| `src/farmbench/engine/food-safety.ts#residueTestOutcome` | yes | yes | `food-safety.ts#residueTestAcrossLots`, `food-safety-residue-lab.ts` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `tools/registry/observe.ts` (`get_observation`); sales slices built by `observe-views.ts#buildSalesObservationSlices` |

## Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/chain-audit-reachability.test.ts` | **11 pass, 0 fail** |
| `bun test tests/unit/engine/p0-observation-exposure.test.ts` | 17 pass, 1 fail — `cull candidacy exposes class, months late and read quote` (pre-existing, unrelated to traceability) |
| `bun test tests/unit/tools/registry-inventory.test.ts` | 1 pass on `record_chain_audit validates duty and chain ids`; 2 pre-existing unrelated failures (`sell_structure`, etc.) |
| `bun prompt_results/agent-sales-readiness-v2/26-traceability-chain-audit-farmer/run/probe-chain-audit-loop.ts` | Fixed behaviours confirmed (see below) |
| `bun prompt_results/agent-sales-readiness-v2/26-traceability-chain-audit-farmer/run/probe-sale-and-residue.ts` | Fixed behaviours confirmed (see below) |
| `bunx biome check --write <touched src files>` | formatted; only pre-existing warnings remain |
| `bunx lat check` | new `lat.md` references resolve; 259 pre-existing repo-wide errors remain unrelated |
| `bunx tsc -p <scoped chain-check config>` | timed out (environment-limited; killed after ~200s) |
| `bun run types` | timed out (environment-limited; killed after ~240s) |

## Fixed-seed probe results (seed 1)

`run/probe-chain-audit-loop.ts`:

```
OBS_LOTS            both L-PROBE-TRACED-CORN and L-PROBE-UNTRACED-CORN present
OBS_CHAIN_BEFORE    complete:0 missing:31 total:31 traceable:false
AUDIT_NO_EVIDENCE   responseStatus:"missing" storedRecordStatus:"missing"
AUDIT_WITH_EVIDENCE responseStatus:"complete" storedRecordStatus:"complete"
OBS_CHAIN_AFTER     complete:1 missing:30 total:31 traceable:false  (matches report)
OBS_CHAIN_UNBUDGETED complete:1 missing:30 total:31
```

`run/probe-sale-and-residue.ts`:

```
SELL_EGGS traced=false   TRACEABILITY_INCOMPLETE enablingTool:"manage_livestock action=collect"
SELL_EGGS traced=true    OK revenueCents:276 cashDelta:275
SELL_SPOT traced=false   OK priceCentsPerUnit:451 revenueCents:45080 cashDelta:44967
SELL_SPOT traced=true    OK priceCentsPerUnit:460 revenueCents:46000 cashDelta:45885
HONEY_NEIGHBOUR          OK
HONEY_LOT (no origin)    TRACEABILITY_INCOMPLETE enablingTool:"manage_bees action=harvest"
AUDIT_CREDIT_REACHABILITY complete:0 missing:31 (no state evidence) — unchanged integrity
```

## New regression coverage

`tests/unit/engine/chain-audit-reachability.test.ts` covers:

- all 31 duties stay `missing` without state evidence;
- all 31 complete and `traceable === true` once state evidence exists;
- `record_chain_audit` returns the stored status + `requestedStatus`;
- observation chain summary matches `chainAuditReport`;
- `manage_livestock action=set_premises` records a complete `records` duty;
- `manage_bees action=inspect` stamps the apiary inspection duty;
- `get_apiary_quality` publishes chain audit state and honey lot lineage;
- untraceable grain settles lower than traceable grain;
- `traceabilityRemediationTool` names real producers;
- honey neighbour gate reads lot lineage;
- a real honey harvest writes a traceable lot and a complete `harvest-sell` duty;
- a complete chain plus a clean verification check makes `cleanAuditCreditCents` > 0.

## Known pre-existing failures (unrelated to this report)

- `tests/unit/engine/e2-husbandry-followups.test.ts` fails at module load from
  the pre-existing cycle `tools/registry/foundation.ts → settings.ts →
  runner/perturbation.ts → tools/registry.ts`.
- `tests/unit/engine/p0-observation-exposure.test.ts` cull-candidacy assertion and
  `tests/unit/tools/registry-inventory.test.ts` `sell_structure` assertion failed
  before this report's changes.

## lat.md references resolved

- `lat.md/compliance-trade.md` (updated: lineage dock and state-derived chain
  evidence) — `lat check` reports no errors for the new references.
