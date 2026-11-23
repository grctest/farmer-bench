# Stage 4 — Named deadlines

## Question

Do named contract dates, lease notices and RMA cutoffs use the long (~60-day) horizon — and are they all in the surface the agent actually reads?

## Intended contract (docs)

`lat.md/tools.md#Observations` (line 25) promises "contract, insurance, certification, lease and compliance dates on a 60-day horizon". `lat.md/land-water.md#Leases` (line 17) names `leaseNoticeRequiredDay` and `leaseRenews` as the notice-deadline rules; `lat.md/information-programs#Insurance` (line 31) names the RMA 72-hour/Dec-10 window and `RMA_CROP_PROFILES`. `lat.md/finance.md` (line 35) and `lat.md/tool-catalog.md#Money and risk` (line 23) point to the obligations tool.

## What works — verified 60-day foresight

`src/farmbench/engine/observe.ts#namedDeadlines:1687-1930` is live via `buildObservation:984`. `--seed 1` trace (`trace.ts`, 1460 ticks) produced:

| Named kind | First day seen | First `daysUntil` | Enabling tool |
|---|---|---|---|
| `lease_notice` | 125 | 60 | **none** |
| `lease_renewal` | 125 | 60 | **none** |
| `lease_rent` | 1 | 0 | `get_upcoming_obligations` |
| `compliance_filing` | 1 | 14 | `file_report` |
| `labour_filing` | 1 | 59 | `file_labour_compliance` |
| `safety_inspection` | 30 | 60 | `get_safety_status` |
| `estimated_tax_payment` | 30 | 60 | `pay_estimated_tax` |
| `tax_return` | 305 | 60 | `file_tax_return` |
| `insurance_claim_cutoff` (RMA Dec 10) | 1 | 343 | `report_crop_loss` |

`LEASE_NOTICE_DAY = 185` (`lease-engine.ts:15`); notice first appears on day 125 — exactly 60 days ahead, with the action window still open. Enrolling insurance on day 1 (`action3.ts`) produced `insurance:POL-1:sales_closing` at day 69 (`daysUntil:5`), `acreage_report` at day 140 (`daysUntil:56`), `premium_due` at day 191 (`daysUntil:36`). Signing a forward contract with `deliveryDay:200` (`contract2.ts`) produced `contract_delivery` at day 145 (`daysUntil:55`). So lease, insurance and contract dates all satisfy the 60-day foresight guarantee.

## What is broken or missing for an AI agent

- **A second, divergent named-deadline helper omits these entirely.** `get_upcoming_obligations` returns `deadlines: upcomingNamedDeadlines(state, requested)` (`registry/finance.ts:101-133, 870`) containing only `fsa_election` (day 30), `fsa_acreage_report` (137), `fsa_payment` (215) and certification expiries — with a 30-day default horizon. The `diverge.ts` probe on day 1: `ONLY_IN_TOOL: ['fsa_election']`, `ONLY_IN_OBS: [lease_rent, 2 filings, rma cutoff, labour filing]`. An agent that reads only the always-on observation never sees the FSA contract/program dates; an agent that calls only the tool never sees lease notice, RMA cutoff, contract delivery, insurance policy dates, payroll, tax or safety. See F1.
- **No enabling tool on the key named deadlines.** Lease notice/renewal (`observe.ts:1784-1800`), contract delivery/payment (`:1711-1737`), insurance policy dates (`:1738-1760`) and non-crop renewal (`:1813-1827` — this one *does* pass one) mostly call `push` without an `enablingTool`. Probe examples all show `"enablingTool":null`. The tools themselves exist and are registered (`give_lease_notice` at `registry/leases.ts:847`, `file_acreage_report`, `sell_spot`/`settle_elevator`, `enroll_insurance`), so the deadline is an advisory-only record. See F2.
- **Published lease-notice helpers have no live production caller.** `leaseNoticeRequiredDay`, `leaseRenews` and `missedNoticeRecurrenceDay` (`engine/leases.ts:15-17, 25-27, 52-57`) are re-exported through `public/engine-finance.ts:128-130` but referenced in `src/` only by their definitions/re-exports; `buildObservation` reads `lease.noticeDay` directly instead. See F7.

## Fix

Collapse `upcomingNamedDeadlines` into `namedDeadlines` (one helper, one horizon) and call it from both `buildObservation` and `get_upcoming_obligations` so every named date appears in the always-on slice with one rule. Pass `enablingTool` for every named `push` (lease notice → `give_lease_notice`, renewal → `get_lease_status`, contract delivery → `sell_spot`, insurance sales closing → `enroll_insurance`, acreage report → `file_acreage_report`, premium due → `get_insurance_status`). Either wire the three lease helpers into `namedDeadlines` as the source of `noticeDay` or delete them and update `lat.md/land-water.md#Leases`.

## Evidence citations

`--seed 1` probes `trace.ts` (`LEASE_NOTICE first day 125 / daysUntil 60`, named-kind table), `action3.ts` (insurance dates), `contract2.ts` (`contract_delivery` at 55), `diverge.ts` (`ONLY_IN_TOOL` / `ONLY_IN_OBS`); `src/farmbench/engine/observe.ts#namedDeadlines:1687-1930`, `:1711-1760`, `:1784-1800`; `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines:101-133`, `:870`; `src/farmbench/engine/leases.ts:15-27,52-57`; `lat.md/tools.md#Observations:25`.
