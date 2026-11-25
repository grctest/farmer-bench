# Food-safety and traceability farmer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, or runtime probe was executed.

## Technical support (source-verified)

Source-verified: `get_food_safety_status`, `get_herd_status`, `get_observation`, `manage_livestock action=treat`, the livestock/processed/direct sale tools and `record_chain_audit`/`verify_field` are registered and reach real handlers. `recordTreatment`/`checkLivestockSaleAllowed` enforce integer withdrawal ticks; `sellLivestockProduct` runs a seeded residue test and a unified `livestockSaleGate`; `processValueAddedBatch` mints graded finished lots and `finishedGoodSaleBlock` gates their sale; `evaluateVerificationCheck` consumes operations-log actions. Gaps: the residue draw is keyed by day/phase rather than lot alone, the residue fine fires before other sale gates, the processed-product withdrawal gate is species-agnostic, and chain-audit status is self-attested. Technical support is partial.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed; blocked-versus-clean sale cash, fines and NAV outcomes are unmeasured. The published reference is a committed artifact for the scripted driver.

## Scope

The saleability-guardian persona: treatment records, withdrawal countdowns, seeded residue tests, lot lineage, sale gates and evidence, traced over a 365-day `standard` horizon. Ration formulation, breeding and price strategy are out of scope. No seed, ruleset or opening scenario was executed.

## Method and evidence labels

Prompt read in full; all non-test design and implementation-map docs plus README/CHANGELOG read; traced registry assembly, schema export and validation, dispatcher gating, handlers, engine mutation, Night settlement, observation, ledger/NAV and invariants. Searched callers of residue, withdrawal, traceability, processing and audit helpers. Prior audit reports were not used as authority. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed** claim.

## Severity counts

Critical 0; High 0; Medium 4; Low 0. Re-check live source because a concurrent remediation wave may have closed a mapped item.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Treatment discipline | [stage-2-treatment-discipline.md](stage-2-treatment-discipline.md) | Partially functional |
| 3 | Residue testing | [stage-3-residue-testing.md](stage-3-residue-testing.md) | Partially functional |
| 4 | Traceability | [stage-4-traceability.md](stage-4-traceability.md) | Partially functional |
| 5 | Sale gates | [stage-5-sale-gates.md](stage-5-sale-gates.md) | Partially functional |
| 6 | Evidence | [stage-6-evidence.md](stage-6-evidence.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues


- **M-37-1 (Medium):** `residueTestOutcome` includes clock day/phase in its seed coordinate, so a given lot's buyer-test result changes across days/phases rather than being lot-stable.
- **M-37-2 (Medium):** `sellLivestockProduct` posts a residue fine/violation/standing hit before `livestockSaleGate`, so a sale already blocked by standstill/quarantine/certificate still incurs the residue penalty.
- **M-37-3 (Medium):** `finishedGoodSaleBlock` treats any herd of any species in withdrawal as blocking every `processed_*` sale.
- **M-37-4 (Medium):** `record_chain_audit` validates the duty id against `allDuties()` but accepts a caller-supplied `status='complete'` with no completed-work check.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
