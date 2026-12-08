# Findings and fixes — custom-hire operator

Ranked Critical/High/Medium/Low. Source-verified unless labelled. Runtime not re-probed.

## F26-03 (High) — `accept_custom_job` settles revenue and standing from caller-declared completion

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/market-channels.ts` (`accept_custom_job` invoke, lines 1295-1309); `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (lines 365-431).
- **Why:** the registry forwards caller `completed` and `daysLate` straight into `acceptCustomJob`. `completed` defaults to `true` (`const completed = options.completed !== false`). Revenue is credited (`cash`/`custom_work`) at acceptance, and the late liability and standing hit are computed from those caller values. The field-effect work order is created only when `completedCleanly`, but payment does not depend on that work order ever completing. An agent can therefore book a clean, on-time job (and the best standing) without the field work happening, and can suppress liability with `daysLate: 0`.
- **Exact fix:** remove `completed`/`daysLate` from the public schema and derive both from the persisted work-order status and its completion clock (e.g. compare `order.completedTick` to the offer deadline). Settle revenue when the work order completes, not at acceptance; on a failed/late order post the liability from state. `hours` should likewise be rejected in favour of scheduler-derived hours.
- **Positive regression:** accepting an offer creates a work order; no cash is posted until it completes; on-time completion posts the published revenue and +standing; late completion posts the computed liability and the standing hit.
- **Negative regression:** a caller passing `completed:true, daysLate:0` cannot increase cash or standing above the work-order-derived outcome; a second acceptance of the same offer still returns `ALREADY_ACCEPTED` with no second payment.
- Re-verified: `tools/registry/market-channels.ts:1295-1309` still forwards caller `hours`/`completed`/`daysLate`; `engine/custom-job-market.ts:365-366` still defaults `completed` to true and `:405-431` still settles cash at acceptance (source-verified). Additional detail: `customJobFieldEffect` looks up a field by `candidate.id === offer.clientId || candidate.parcelId === offer.clientId` (`:149-155`), but a neighbour offer's client id is `neighbour:<id>`, so for ordinary neighbour offers no work order is created at all - the payment has no delivery counterpart, not merely an unrequired one.
- Improved fix: the original fix ("derive completion from the persisted work-order status") is incomplete because no work order exists on the neighbour-offer path. Persist an accepted-job record with the offer's fixed deadline (see F26-04) and either create the field-effect order against the neighbour's field/premises deliberately or refuse the acceptance with an enabling tool; settle revenue only when that record reaches completion, and derive `daysLate` from the persisted deadline. Regression scenarios as above, plus: an offer with no resolvable neighbour field settles nothing and returns a specific refusal rather than paying.

## F26-04 (Medium) — published custom-job offers never age; deadlines slide daily

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` (lines 222-241, 269-270).
- **Why:** offers are regenerated from neighbours/program applications on every read, with `deadlineDay = min(365, state.clock.day + 7 + ...)` and `deadlineYearIndex = state.clock.yearIndex`. The deadline therefore moves forward each day, so an offer never expires and the only lateness that exists is the caller-declared `daysLate`. There is no durable offer record to be late against.
- **Exact fix:** persist published offers with a fixed deadline (and offer id) when first generated, expire them at Night, and compute lateness against that persisted deadline.
- **Positive regression:** an unaccepted offer expires after its deadline and disappears from the quote list; an accepted-late job is marked late from the clock.
- **Negative regression:** quoting twice on the same day returns identical offers; a new day does not silently extend an existing offer.
- Re-verified: `engine/custom-job-market.ts:222-276` - both offer sources still compute `deadlineDay` from `state.clock.day` (`:236`, `:269`) (source-verified).

## F26-02 (Low) — `quote_custom_job`/`accept_custom_job` have no hand-written schema or fallback entry

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/market-channels.ts:1270-1311`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (line 287); `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (line 358).
- **Why:** both tool definitions omit `inputSchema`, and neither name has a fallback entry, so exported arguments fall back to `['action']` and alias normalization cannot map `offer_id`/`id`. The handlers still accept aliases manually via `stringArgAny`, but the advertised schema under-describes them.
- **Exact fix:** add hand-written schemas (or fallback entries) listing `offerId`, `offer_id`, `id`, `hours`, and (after F26-03) only the supported fields.
- **Positive regression:** `exportToolSchemas` shows `offerId` and its aliases for both tools.
- **Negative regression:** an unknown argument is not silently accepted as a documented field.
- Re-verified: `tools/registry/market-channels.ts:1270-1311` still defines both tools without `inputSchema`, and neither name appears among the `.ts` fallback maps in `tools/input-schema-fallbacks.ts` (source-verified).

## F26-05 (Low) — documented implementation-map files are missing

- **Evidence class:** source-verified (filesystem).
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Why:** named by the brief but absent from `lat.md/`.
- **Exact fix:** restore or update the brief to current names.
- **Positive regression:** every referenced file resolves. **Negative regression:** a missing wiki target is reported by `lat check`.
- Re-verified: none of the four files exists in the current `lat.md/` listing (source-verified filesystem).

---

## New findings (enhancement pass)

## NEW-01 (Medium) — `accept_custom_job` applies the ancillary phase cap per call, not per phase

- **Severity:** Medium (economically exploitable; the season ceiling still bounds the total).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (`:405-415`); contrast `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents` (`:71-79`) and `#phaseAncillaryCapCents` (`:45-51`), consumed cumulatively by `tools/registry/finance.ts` (`:2560-2589`).
- **Why:** `acceptCustomJob` computes `cappedAncillaryIncomeCents(grossCents, phase)` for one job and subtracts only the season remainder. It never reads or writes the per-phase `recordedThisPhaseCents` ledger that `record_ancillary_income` uses, so N accepted offers in the same phase each receive up to the full phase cap (morning 6,000 / afternoon 9,000 / evening 4,500 / night 3,000 cents) instead of sharing it. The two income paths also cannot see each other's phase usage. With several neighbours the phase cap is bypassed several-fold; only `SEASON_ANCILLARY_CAP_CENTS` (4,000,000) still binds.
- **Fix:** route both paths through one persisted phase/season ancillary ledger (or have `acceptCustomJob` read and update `extendedSystems.ancillary` with `capPhase`, `capDay` and `recordedThisPhaseCents`), so the phase cap is cumulative across `accept_custom_job` and `record_ancillary_income`.
- **Positive regression:** two offers accepted in one evening record at most 4,500 cents combined; a third is refused or truncated with the remaining cap reported.
- **Negative regression:** a single offer in a fresh phase still receives its full capped amount; the season cap and duplicate-offer refusal are unchanged.

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| F26-03 | Confirmed (High); fix improved |
| F26-04 | Confirmed (Medium) |
| F26-02 | Confirmed (Low) |
| F26-05 | Confirmed (Low) |
| NEW-01 | New (Medium) |

Confirmed 4 · Corrected 0 · Invalidated 0 · New 1. No original finding was invalidated; none was runtime-probed (fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days - runtime not re-probed).
