# Findings and fixes — custom-hire operator

Ranked Critical/High/Medium/Low. Source-verified unless labelled. Runtime not re-probed.

## F26-03 (High) — `accept_custom_job` settles revenue and standing from caller-declared completion

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/market-channels.ts` (`accept_custom_job` invoke, lines 1295-1309); `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (lines 365-431).
- **Why:** the registry forwards caller `completed` and `daysLate` straight into `acceptCustomJob`. `completed` defaults to `true` (`const completed = options.completed !== false`). Revenue is credited (`cash`/`custom_work`) at acceptance, and the late liability and standing hit are computed from those caller values. The field-effect work order is created only when `completedCleanly`, but payment does not depend on that work order ever completing. An agent can therefore book a clean, on-time job (and the best standing) without the field work happening, and can suppress liability with `daysLate: 0`.
- **Exact fix:** remove `completed`/`daysLate` from the public schema and derive both from the persisted work-order status and its completion clock (e.g. compare `order.completedTick` to the offer deadline). Settle revenue when the work order completes, not at acceptance; on a failed/late order post the liability from state. `hours` should likewise be rejected in favour of scheduler-derived hours.
- **Positive regression:** accepting an offer creates a work order; no cash is posted until it completes; on-time completion posts the published revenue and +standing; late completion posts the computed liability and the standing hit.
- **Negative regression:** a caller passing `completed:true, daysLate:0` cannot increase cash or standing above the work-order-derived outcome; a second acceptance of the same offer still returns `ALREADY_ACCEPTED` with no second payment.

## F26-04 (Medium) — published custom-job offers never age; deadlines slide daily

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` (lines 222-241, 269-270).
- **Why:** offers are regenerated from neighbours/program applications on every read, with `deadlineDay = min(365, state.clock.day + 7 + ...)` and `deadlineYearIndex = state.clock.yearIndex`. The deadline therefore moves forward each day, so an offer never expires and the only lateness that exists is the caller-declared `daysLate`. There is no durable offer record to be late against.
- **Exact fix:** persist published offers with a fixed deadline (and offer id) when first generated, expire them at Night, and compute lateness against that persisted deadline.
- **Positive regression:** an unaccepted offer expires after its deadline and disappears from the quote list; an accepted-late job is marked late from the clock.
- **Negative regression:** quoting twice on the same day returns identical offers; a new day does not silently extend an existing offer.

## F26-02 (Low) — `quote_custom_job`/`accept_custom_job` have no hand-written schema or fallback entry

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/market-channels.ts:1270-1311`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (line 287); `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (line 358).
- **Why:** both tool definitions omit `inputSchema`, and neither name has a fallback entry, so exported arguments fall back to `['action']` and alias normalization cannot map `offer_id`/`id`. The handlers still accept aliases manually via `stringArgAny`, but the advertised schema under-describes them.
- **Exact fix:** add hand-written schemas (or fallback entries) listing `offerId`, `offer_id`, `id`, `hours`, and (after F26-03) only the supported fields.
- **Positive regression:** `exportToolSchemas` shows `offerId` and its aliases for both tools.
- **Negative regression:** an unknown argument is not silently accepted as a documented field.

## F26-05 (Low) — documented implementation-map files are missing

- **Evidence class:** source-verified (filesystem).
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Why:** named by the brief but absent from `lat.md/`.
- **Exact fix:** restore or update the brief to current names.
- **Positive regression:** every referenced file resolves. **Negative regression:** a missing wiki target is reported by `lat check`.
