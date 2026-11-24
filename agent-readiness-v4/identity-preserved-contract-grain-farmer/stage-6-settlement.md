# Stage 6 — Settlement (v4)

## Intended behavior

`prompts/25-identity-preserved-contract-grain-farmer.md` §3.6 asks for `identityPreservedSettlementCents`/`maltingBarleySettlementCents` on spec, `failedLotPriceCents`/`contaminationDowngrade`/`FAILED_LOT_DISCOUNT_CENTS_PER_BU` off spec, and delivery-window penalties.

## Current state

**Works (source-verified, runtime not re-probed).** In-spec malting/IP premiums and the pass/fail feed spread reach cash (`src/farmbench/tools/registry/markets-specialty.ts:809-947`, `src/farmbench/engine/specialty-contracts.ts:171-191,311-333`; F-02/F-03), the elevator path pays the malting premium without double-charging drying (F-04), duplicate notices are deduplicated (F-05), and delivery-window misses create a real `kind:'delivery'` item and lower standing (F-14). A committed `specialty_ip_malting_sale` scenario settles with a balanced ledger and +50,000¢ target value flow (`docs/reference/scripted-year-baseline.json:145-174`).

**Broken/missing.** N-01/N-02 can prevent a compliant lot from reaching this stage (isolation fails closed; cleanout passes vacuously). N-03: no dated specialty deadline is surfaced until slot reservation at settlement. No money-minting defect remains.

## Fix

Provide the isolation writer and cleanout evidence; quantify/date contract terms at signing. Exact fixes in `findings-and-fixes.md`.

## Verdict

Settlement itself is money-correct and crash-free; the gate inputs and calendar are the residuals.
