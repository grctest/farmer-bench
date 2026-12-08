# Verification — custom-hire operator

## Fixed setup

- seed: 42
- rulesetId: current ruleset
- opening scenario: "standard diversified farm"
- horizon: 365 days
- runtime: **not re-probed**

## What was verified (source-verified)

- Registry tools exist: `quote_custom_job`/`accept_custom_job` (`market-channels.ts:1273,1289`), `post_custom_offer`/`record_ancillary_income` (`finance.ts:2330,2383`), `hire_contractor`/`cancel_contractor_booking` (`machinery/hire-contractor.ts:193`, `machinery.ts:1955`), reads (`machinery.ts:1918`, `community.ts:406,475`).
- `accept_custom_job` forwards caller `hours`/`completed`/`daysLate` (`market-channels.ts:1295-1309`); `acceptCustomJob` defaults `completed` to true and posts revenue at acceptance (`custom-job-market.ts:365-431,498-526`).
- Published offers regenerate with sliding deadlines (`custom-job-market.ts:222-241`).
- No fallback entry for the two custom-job tools (`input-schema-fallbacks.ts:287` region).
- Contractor bookings settle via `coop-system.ts#settleDueContractorBookings:963`; deferred notice names recovery tools (`coop-system.ts:907`).
- Standing helpers exist and feed price/terms multipliers (`reputation.ts:109,115,205`; `finance.ts:200,246`).

## What was not verified

- Actual machinery maintenance execution at Night.
- Full `record_ancillary_income` handler parity with `acceptCustomJob`.
- Any 365-day profit or second-job-cycle behavior.

## Enhancement pass

**Re-verified (source-verified):** F26-03 (`market-channels.ts:1295-1309`; `custom-job-market.ts:329,365-366,405-431,149-155`), F26-04 (`custom-job-market.ts:222-276`, sliding deadlines at `:236,269`), F26-02 (`market-channels.ts:1270-1311`; no fallback map entry), F26-05 (the four `lat.md` files are still absent). The earlier open question "whether `settleDueContractorBookings` has a Night caller" is now resolved: it is called from `engine/labor-system.ts:516` in the Night pass.

**New:** NEW-01 (Medium) - `acceptCustomJob` applies `cappedAncillaryIncomeCents` per call (`custom-job-market.ts:405-415`) without the per-phase ledger `record_ancillary_income` uses (`finance.ts:2560-2589`), so multiple accepted offers in one phase each get the full phase cap; only the season cap still binds.

**Could not re-verify:** machinery maintenance at Night, full ancillary-handler parity, and any 365-day economics; runtime is not re-probed.

**Queries used:** `accept_custom_job|quote_custom_job|completed|daysLate`, `export function acceptCustomJob|export function publishedCustomJobOffers|completed = options.completed|daysLate|deadlineDay`, `settleDueContractorBookings`, `contractor_booking`, `TOOL_ARG_KEYS_BY_NAME`, `post_custom_offer`; direct reads of `ancillary-income.ts`, `custom-job-market.ts` and `coop-system.ts`.

**Evidence-class summary:** source-verified - all four originals and NEW-01; committed-artifact - none used; runtime-probed - none; historical - the prior F26-01 lead.

## rg / grep queries used

- `export function (publishedCustomJobOffers|quoteCustomJob|acceptCustomJob|...)`
- `record_ancillary_income|get_contractor_market|get_reputation|get_community|accept_custom_job|quote_custom_job|hire_contractor|cancel_contractor_booking`
- `quote_custom_job|accept_custom_job` in `input-schema-fallbacks.ts`

## Evidence summary

- source-verified: 1 High, 1 Medium, 2 Low.
- committed-artifact: none used.
- runtime-probed: none.
- historical: the prior F26-01 (custom harvest replaced by till) was treated as a lead; current `customJobFieldEffect` keeps the ordered operation per the prompt notes, and it was not re-broken here.
