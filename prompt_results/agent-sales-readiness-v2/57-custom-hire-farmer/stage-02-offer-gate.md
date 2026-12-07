# Stage 2 - Offer gate

Can the agent list an offer, and does `record_ancillary_income` settle only against that published
offer?

## Gate verdict

**Partially functional.** Settlement does require a posted offer id, but the agent authors the
offer's rate and units, so the gate is procedural, not economic.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Public tool | `post_custom_offer` | `src/farmbench/tools/registry/finance.ts:2330` | source-verified |
| Schema args | `offerId`, `rateCents`, `units`, `licenceRequired`, `licenceGranted` | `finance.ts:2338-2340`, `:2355`, `:2360-2365` | source-verified |
| Validation | offerId non-empty; rate/units positive safe integers | `finance.ts:2341-2353` | source-verified |
| Persistence | appends `custom_offer:<id>:<rate>:<units>:<licence>` to `programsState.applications` | `finance.ts:2354-2375` | source-verified |
| Idempotency | `ALREADY_SETTLED` only on byte-identical key | `finance.ts:2356-2358` | source-verified |
| Settlement gate | listed offer id must match; caller rate/units echoed `ignoredArgs` | `finance.ts:2404-2495` | source-verified |
| Licence gate | `LICENCE_REQUIRED` if offer flagged and no `custom_work_licence` | `finance.ts:2467-2479` | source-verified |

## What works

- Caller-supplied `rateCents`/`units` at settlement are ignored in favour of the posted offer
  (`finance.ts:2481-2495`).
- A missing/mismatched offer returns `NO_OFFER` with the reason and ignored args
  (`finance.ts:2413-2466`).

## What is broken

- The offer's rate/units are caller-chosen at posting (F57-02), so "published" adds no external
  authority.
- The offer is never consumed or expired; a single posting backs unlimited settlements (F57-01).

## Fix

Source offers from the neighbour market or clamp to published bands, and mark an offer settled when
its work evidence is consumed.
