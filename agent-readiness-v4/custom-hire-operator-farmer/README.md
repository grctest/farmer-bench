# Custom-hire operator — agentic readiness audit (v4)

A fresh, current-state audit of whether a field-services agent — selling tillage, planting, spraying, harvest and hauling work to neighbours within ancillary caps — can run a coherent 365-day season through FarmBench's public tool surface. v4 re-derives every v3 finding against the current tree; v1/v2/v3 were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: the seven stages of `prompts/26-custom-hire-operator-farmer.md` §3 — orientation, capital, booking, delivery, revenue, standing, profit; contractor capacity/quotes, machinery/fuel/shop, ancillary caps and liabilities, neighbour standing/reputation and fixed-seed evidence.
- Out of scope: crop/livestock production depth except where a custom job needs a field or machine; home life and succession.

## Method

1. Read the prompt in full, the v3 folder, v1/v2 for reference, `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 remediation). `lat search` returned nothing (no LLM key); direct doc reads and `lat locate` were used.
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW`, `REGRESSED` or `FIXED`-with-residual finding and confirmed the current symbol/line (`finance.ts`, `ancillary-income.ts`, `machinery.ts`, `market-channels`/`registry` search, `lifecycle-drivers.ts`, reference baseline).
3. Follow-up after the intervening commit: re-verified the reference artifact, the bidirectional profitability-flag checks, and every still-open finding against current `src/...`; no still-open finding was closed by the landed change set.
4. **Runtime limit:** no new fixed-seed dispatcher probe was run; findings are "source-verified, runtime not re-probed". No probe result is fabricated.

## Fresh bottom line

The service business remains **mostly agent-ready at the transaction level**: capped ancillary jobs post real cash and return `OK`, phase caps and the dominance guard are enforced, late work charges a real liability, contractor capacity is state-dependent, immediate hires post fuel/wear, cancellation is unified at 25%, and the custom-work levers are advertised. One v3 residual closed: **NEW-4** (the stale `@intentional-unwired` marker on `ancillary-income.ts`) is gone; **F18**'s benchmark half is only PARTIAL — the reference is 2/3 profitable (seed 1 unprofitable) with published flags verified bidirectionally against recomputed profit (`docs/reference/scripted-year-baseline.json:14-44`, `scripts/check-reference-year.ts:13,40-55`) and a committed `custom_hire` mechanic scenario posts +6,000¢ (`:299-316`), but no service-specific band exists.

Still open: **F2/F9 (High/Medium)** — there is still no neighbour-authored demand or `quote_custom_job`/`accept_custom_job` sell-side flow, and with an empty offer table `record_ancillary_income` still accepts caller-supplied rate/units (`src/farmbench/tools/registry/finance.ts:1820-1825`); **NEW-1 (High)** — the owner-hour guard is still skipped when `ownerHours` is omitted with `offFarmHours = 0` and an available owner (`finance.ts:1838-1844`); **NEW-2/NEW-3 (Medium)** — `get_contractor_market` still shows raw unadjusted quotes (`src/farmbench/tools/registry/machinery.ts:856-879`) and late-work reputation still hits a raw `clientId` key without touching neighbour standing or the `contractor` score (`finance.ts:2091-2099`); **F13/F18 residuals** — no lean service opening, no full-season custom-hire driver. No NEW or REGRESSED defect found.

Verdict: transactions settle honestly, but the demand side, the capacity override and the standing feedback loop are still missing — "pay back machinery within the caps" cannot be demonstrated end-to-end.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | Critical | FIXED | Capped ancillary jobs post real cash and return `OK`. |
| F2 | Critical | still-open (partial) | Offer seam exists; no seeded demand and caller rate fallback remains. |
| F3a/F3b | High | FIXED | Cumulative phase cap and dominance guard enforced. |
| F4 | High | FIXED | `customWorkLateLiabilityCents` posts a real loss. |
| F5 | High | FIXED | Contractor quotes/capacity observable. |
| F6 | High | FIXED | Bookings/reputation feed `bookContractor`. |
| F7 | Medium | FIXED | `share_equipment direction=lend` credits `custom_work`. |
| F8 | Medium | FIXED | Hire posts fuel/wear and advances machine condition. |
| F9 | Medium | still-open | No sell-side accept/quote counterparty flow. |
| F10 | Medium | FIXED | Profit levers list `custom_work`/`custom_capacity`. |
| F11 | Medium | FIXED | Immediate `spraying`/`plant` hires return `ENABLING_TOOL_REQUIRED`. |
| F12 | Low | partial | Owner-hour helpers wired, but guard skippable (NEW-1). |
| F13 | Low | still-open | Canonical opening gifts ten machines; no service opening. |
| F14 | Medium | FIXED | `clientId` must be a real neighbour. |
| F15/F16 | Low | FIXED | Negative-margin jobs post the real loss and return `OK`. |
| F17 | Medium | FIXED | Cancellation unified at 25%. |
| F18 | Medium | PARTIAL (benchmark) / still-open (driver) | Profitable floor + `custom_hire` mechanic scenario; driver is a no-op probe. |
| N1 | Medium | FIXED | Booking ids skip used ids. |
| N2 | Low | partial | `get_competitors` exposes capacity; NPC arena empty on plain opening. |
| N3 | Low | FIXED | `customWorkMarginCents` wired. |
| NEW-1 | High | still-open | Owner-hour conflict guard bypassed when `ownerHours` omitted. |
| NEW-2 | Medium | still-open | `get_contractor_market` shows unadjusted quotes. |
| NEW-3 | Medium | still-open | Standing/reputation does not reach future quotes. |
| NEW-4 | Low | FIXED | Stale `@intentional-unwired` marker removed. |
| NEW-5 | Low | still-open (partial) | Description softened, but empty-table caller rate fallback still settles. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Rates, community, reputation, machinery, levers, quote visibility |
| [stage-2-capital.md](stage-2-capital.md) | Buy/lease, fuel/bulk, maintenance, shop |
| [stage-3-booking.md](stage-3-booking.md) | Quotes, capacity, cancellation, sell-side gap |
| [stage-4-delivery.md](stage-4-delivery.md) | Field effects, fuel/wear ledger, timeliness |
| [stage-5-revenue.md](stage-5-revenue.md) | Offers, caps, dominance, margin, late liability, owner hours |
| [stage-6-standing.md](stage-6-standing.md) | Neighbour standing and counterparty reputation feedback |
| [stage-7-profit.md](stage-7-profit.md) | Profitable floor and missing full-season evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — revenue never settles or the service enterprise is not modelled.
- **High** — core economics or agent-facing information wrong.
- **Medium** — localised wiring/UX/consistency defect.
- **Low** — calibration, trap, stale metadata or missing evidence.
- Status: **FIXED** verified closed in current source/artifacts; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4.
- **PARTIAL** = benchmark/partial fix landed with a named residual; treated as still-open for readiness.
