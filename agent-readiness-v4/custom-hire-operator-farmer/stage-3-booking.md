# Stage 3 — Booking (v4)

## Intended behavior

`prompts/26-custom-hire-operator-farmer.md` §3.3 asks for `hire_contractor`/contractor tools used in reverse, quoted rates, crew-day capacity, `cancel_contractor_booking` and standing-adjusted capacity.

## Current state

**Works (source-verified, runtime not re-probed).** `bookContractor` uses `contractorContext` (booked crew-days + `getCounterpartyReputation(state,'contractor')`) through `contractorAdjustedRemainingPct` (`src/farmbench/engine/contractor-capacity.ts#contractorAdjustedRemainingPct`, `src/farmbench/tools/registry/machinery.ts:80-89,1098,1182-1184`; F6). Booking ids skip used ids (N1) and cancellation is uniformly 25% (`CONTRACTOR_CANCELLATION_PCT`, F17).

**Broken/missing.** F2/F9: `hire_contractor` is buyer-side only; no neighbour-authored job or `quote_custom_job`/`accept_custom_job` sell-side flow exists, so "use contractor tools in reverse" is still unimplemented. F5 residual: `get_contractor_rate` is a thin calculator. NEW-2: the market read is not capacity-adjusted.

## Fix

Build a real neighbour-demand + accept/quote flow, adjust the read tool, and relabel `get_contractor_rate`. Exact fixes in `findings-and-fixes.md`.

## Verdict

Booking mechanics are coherent for subcontracting capacity; the actual service-selling flow is absent.
