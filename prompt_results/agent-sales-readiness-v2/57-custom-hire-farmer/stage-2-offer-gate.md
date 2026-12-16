# Stage 2 - Offer gate

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/finance.ts#record_ancillary_income` (2746-2868), `#completedHarvestWorkEvidence`, `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` / `#quoteCustomJob`.

## What works

- Without a posted offer the call returns `NO_OFFER`; with posted `custom_offer:<id>:<rate>:<units>:<licence>` entries, only a matching `offerId` settles, and `rateCents`/`units` are read from the offer (`finance.ts:2767-2858`). Caller-supplied `rateCents`/`units` are echoed as `ignoredArgs`.
- A licence-gated offer refuses without the `custom_work_licence` flag (`LICENCE_REQUIRED`).
- Custom work requires a completed harvest work order bound to a machine (`NO_WORK_EVIDENCE`, enabling `harvest_field`) - posting an offer is not enough.
- The custom-job market path (`acceptCustomJob`) settles one offer idempotently with `ALREADY_ACCEPTED`, `NO_OFFER`, `LICENCE_REQUIRED`, `UNKNOWN_NEIGHBOUR` and `CAPACITY_EXCEEDED` gates.

## What is broken

No gate defect. The offer table lives in `programsState.applications` string markers, which is fragile but functional.

## Fix

None.
