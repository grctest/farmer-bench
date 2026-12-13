# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence chain

- Cash from the chain audit: `cleanAuditCreditCents` (`verification.ts:913-917`) pays `CLEAN_AUDIT_CREDIT_CENTS` (5,000) only when `auditReady`, which reads `chainDutiesComplete/Total` (`verification.ts:860, 901-904`). That is the only direct cash tied to chain completeness.
- Cash from lineage: none directly. Lineage avoids a refusal or a 20% foreign-matter failure (and its 30,000-cent fine), so its value is avoided loss, not a posted credit (`food-safety.ts:221-261`).
- Standing: the honey donation/neighbour outlet is gated by `chainAuditReport.traceable` (`community.ts:398`), and donations move community standing (`community.ts#pricedStandingPoints`, `:478-495`). So chain completeness can indirectly raise standing through donation.
- NAV: an unsaleable/untraceable animal-product lot stays in inventory at book value; a refused or failed lot can force a zero-value disposal (`refusedSaleDisposal`), which lowers NAV.
- Evidence: `credentials.chain` (`observe-views.ts:1262-1290`), `get_chain_audit` (`foundation.ts:1138`), `get_welfare_report`-style reads of `verificationFieldsFor` through the records tool (`records.ts:100-101`), and per-lot `traceable`/`residueTest` in the lot read (`observe-views.ts:946`; `observe.ts:3022-3024`).

## What works

The chain-audit mechanic is not cosmetic: it pays a bounded credit, moves standing through a gated donation outlet, and feeds the conduct score. Lineage changes sale acceptance on residue-tested products.

## What is broken or missing

- No runtime probe was executed, so no fixed-seed dollar figures are claimed. Source-level, the direct cash is capped at 5,000 cents per clean audit - small relative to a season.
- There is no price premium for a traceable grain lot, so the main sale channel sees no lineage value (stage 3).
- The failed residue result stays on the lot for the rest of the run and there is no evidence trail of *why* (foreign matter versus residue) beyond `reason`/`riskPct`.

## Agent impact

The agent should treat lineage as a compliance requirement, not a revenue lever, and avoid irreversible lab tests until lineage is settled.

## Fix

- If lineage is meant to be a value flow, add a bounded, state-derived traceability factor to `settledLotPriceCents` for grain outlets (not a caller argument).
- Include the failed test's branch (`FOREIGN_MATTER` vs `RESIDUE`) and the lineage state at test time in the persisted result for later appeal/audit.
