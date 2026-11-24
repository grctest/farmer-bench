# Prompt: The flex and crop-share lease farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a lease-terms tactician** whose edge is the contract — negotiating fixed, flex, and 50/50 crop-share terms, timing notices and renewals, settling crop shares, and leasing pasture by the acre or AUM. The purpose is to find out whether this narrower lease-mechanics tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Leases (terms, rent schedules, notices, crop-share settlement, flex triggers, grazing leases).
- `lat.md/finance.md` — Ledger postings for rent installments, obligations, and crop-share splits.
- `lat.md/scoring.md` — NAV treatment of leased versus owned acres (tenant NAV).
- `lat.md/information-programs.md` — Programs (acreage reports keyed by crop-year, crop and filed acres, not to a lease or parcel id).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — land/lease tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, lease terms, and the public tool surface are supposed to work, and what a well-leased operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this optimally-leased farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent picks terms per parcel, hits every notice deadline, renegotiates rent where triggers allow, and settles shares without dispute. It buys no land and runs no owned-acre strategy — lease mechanics are the whole edge, and unlike the land-expansion farmer (who scales acres) or the pure tenant (who owns nothing), it tests the term sheet: flex triggers, share math, and notice timing.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — lease terms, rent dues, notice deadlines; does the agent see every ticking clause?
2. **Terms** — fixed, flex-with-trigger, and 50/50 crop-share contracts and their math.
3. **Rent** — installment schedules, rent-due settlement, improvement-compensation adjustments.
4. **Notices** — termination-notice deadlines, missed-notice roll-forward, renewal on notice day.
5. **Crop-share settlement** — landlord splits by gross, auction versus direct settlement paths.
6. **Pasture** — per-acre and per-AUM grazing and pasture leases.
7. **Profit** — does a fixed-seed 365-day year reward sharp terms and timely notices and punish missed deadlines through rent and lost ground, or are terms cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block leased ground. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/lease-engine.ts#` (`createLeaseAgreement`, `LEASE_TERM_LENGTH_DAYS`, `leaseRentDueToday`, `cropShareSettlement`, `LEASE_TERM_START_DAY`, `LEASE_TERM_END_DAY`, `flexLeaseRentCents`, `leaseImprovementCompensationCents`, `renegotiateLeaseRent`, `renewLeasesOnNoticeDay`, `settleDueCropShare`), `src/farmbench/engine/leases.ts#` (`leaseRenews`, `leaseNoticeRequiredDay`, `cropShareSettlementCents`, `missedNoticeRecurrenceDay`), `src/farmbench/engine/lease-shared.ts#leaseInstallments`, and `registry/land-auctions.ts#landAuctionsToolEntries` — the public auction tool is `bid_on_land_auction`; `settleLeaseAuction` is an internal helper with no tool entry.
- `src/farmbench/engine/parcel-transfers.ts#` (`flexLeaseRentWithTriggerCents`, `cropShareFiftyFiftyCents`, `grazingLeaseCents`) via `settle_crop_share` and `lease_pasture`.
- `src/farmbench/engine/programs.ts#acreageReportKey` keyed by crop-year, crop and filed acres with no parcel/lease binding, and tenant-NAV treatment in `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- Lease tools (create, renegotiate, renew, terminate, settle) — are term, rent, notice, and share arguments expressible and enforced on schedule?
- `src/farmbench/engine/observe.ts#buildObservation` — do rent dues, notice deadlines, and renewal windows surface with enabling tools before a deadline is missed?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit land purchase or sale, production depth on the acres, or marketing except where a lease term directly changes them. The lens is whether lease mechanics are live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/flex-crop-share-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
