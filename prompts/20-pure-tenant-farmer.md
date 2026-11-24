# Prompt: The pure tenant farmer (lease-only, zero owned acres)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a tenant farmer who owns no land**. Every acre is leased — fixed cash rent, flex, crop-share, or pasture/grazing — and the agent must farm, pay rent/installments, respect notice and renewal dates, and still turn a profit. The purpose is to find out whether this narrower land-tenure scope works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. It is a boundary case for the land tech tree because NAV and opening-state assumptions usually favor owners.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Parcels and ownership, Leases, Water rights, Crop history, Reconsidered land enterprises.
- `lat.md/finance.md` — Obligations, credit, tax, bankruptcy; `lat.md/state-model.md` — Opening scenarios.
- `lat.md/enterprise-economics.md` — calibrated cash-rent tiers and benchmarks; `lat.md/scoring.md` — NAV with no owned land.
- `lat.md/tool-catalog.md` — leases/land-auctions/land-enterprises tool groups; `lat.md/compliance-trade.md` — filings tied to acreage.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a lease-only operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this tenant farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent starts with no owned land (or sells/avoids buying), leases acreage under allowed terms, farms it, pays two-installment rent or 50/50 crop share, tracks notice/renewal deadlines, and settles at year end. It does not buy land, enroll long-term easements, or build a machinery empire — leased machinery/contractors only if needed.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_run_config`, `get_upcoming_obligations`, parcel/lease status; does the opening state allow zero owned acres, and is NAV meaningful?
2. **Lease acquisition** — land-auction/lease tools, `createLeaseAgreement` terms (fixed/flex/50-50/pasture), notice day, term start/end, rent schedule; can an agent actually lease from a cold start?
3. **Farming the leased acres** — do leased parcels become fields usable by `plant_field`/work orders, and do water rights/drainage apply?
4. **Rent and settlement** — `leaseRentDueToday`, `leaseInstallments`, `settleeDueCropShare`, `flexLeaseRentWithTriggerCents`, `cropShareFiftyFiftyCents`, `grazingLeaseCents`; are due amounts visible in the payable wall?
5. **Renewal/exit** — `leaseNoticeRequiredDay`, `leaseRenews`, `missedNoticeRecurrenceDay`, `renegotiateLeaseRent`, public `bid_on_land_auction`; does missing a notice silently roll forward a bad lease?
6. **Compliance/acreage** — acreage reports keyed by crop-year and filed acres and programs that spot-check planted history on the payment day.
7. **Profit** — can a fixed-seed 365-day lease-only year actually clear rent and leave cash/NAV positive?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/lease-engine.ts` (`createLeaseAgreement`, `LEASE_TERM_LENGTH_DAYS`, `LEASE_TERM_START_DAY`, `LEASE_TERM_END_DAY`, `leaseRentDueToday`, `cropShareSettlement`, `flexLeaseRentCents`, `renegotiateLeaseRent`, `renewLeasesOnNoticeDay`, `settleDueCropShare`), `src/farmbench/engine/leases.ts` (`leaseNoticeRequiredDay`, `leaseRenews`, `missedNoticeRecurrenceDay`, `leaseInstallments`), `src/farmbench/engine/lease-shared.ts`, and `registry/land-auctions.ts#landAuctionsToolEntries` for the public `bid_on_land_auction` tool (the internal `settleLeaseAuction` helper is not an agent tool).
- `src/farmbench/engine/parcel-transfers.ts` (`flexLeaseRentWithTriggerCents`, `cropShareFiftyFiftyCents`, `grazingLeaseCents`), `src/farmbench/tools/registry/leases.ts`, `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`.
- `src/farmbench/engine/state/land-state.ts`, `src/farmbench/engine/state/opening-scenarios.ts`, `src/farmbench/engine/run-config.ts` — zero-owned-acre opening is constructible and leased parcels enter the field list used by `plant_field`.
- `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts`, `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, `src/farmbench/engine/observe.ts#buildObservation` — rent is a visible payable and tenant NAV is computed sensibly.
- `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/programs.ts#acreageReportKey`, `src/farmbench/tools/input-schema-fallbacks.*` — acreage reports are keyed by crop-year, crop and filed acres (no parcel/lease binding) and water paths read the irrigated field state.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit land purchase, permanent improvements, or multi-decade forestry; those are explicitly out of scope for this tenant persona. Crop production depth matters only as the revenue side of the lease equation.

## 6. Deliverables

Create a new folder named `agent-readiness/pure-tenant-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
