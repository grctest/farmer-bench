# Prompt: The flex and crop-share lease farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a lease-terms tactician** whose edge is the contract — negotiating fixed, flex, and 50/50 crop-share terms, timing notices and renewals, settling crop shares, and leasing pasture by the acre or AUM. The purpose is to find out whether this narrower lease-mechanics tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/land-water.md` — **Leases**, **Parcels and ownership**, and **Reconsidered land enterprises**.
- `lat.md/livestock-systems.md` — **Housing and grazing**; `lat.md/community-welfare.md` — **Housing and pasture**.
- `lat.md/information-programs.md` — **Programs** and acreage-report identity rules.
- `lat.md/finance.md` — **Ledger**, **Night settlement**, and **Obligations, tax, and bankruptcy**; `lat.md/finance-night.md` — **Tax and obligations** and **Lending and covenants**.
- `lat.md/scoring.md` — **NAV and outcomes** and **Single-authority valuation adjustments**.
- `lat.md/enterprise-economics.md` — **Chains and sale paths** and **Upkeep, insurance, and lending**.
- `lat.md/tool-catalog.md` — **Money and risk** and **Markets and logistics**; `lat.md/tool-plumbing.md` — **System tool groups**.
- `lat.md/validity-evidence.md#Coverage and methodology` — **Agent-readiness v4 remediation sweep**; `lat.md/lat.md` and `lat.md/provenance-integrity.md` only as current-map leads to re-check in source.

From these documents first, understand how the world, the four-phase/365-day phase clock, lease and finance Night passes, and the public tool surface are supposed to work, and what a well-leased operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this optimally-leased farm and turning a profit. Use a documented fixed seed and the public tool surface. The agent picks terms per parcel, hits every notice deadline, renegotiates rent where triggers allow, and settles shares without dispute. It buys no land and runs no owned-acre strategy — lease mechanics are the whole edge, and unlike the land-expansion farmer (who scales acres) or the pure tenant (who owns nothing), it tests the term sheet: flex triggers, share math, and notice timing.

Record the seed, ruleset, opening scenario, and horizon for every artifact or authorized probe. Do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first and form current findings before consulting prior audits; prior reports are leads only. Do not run `bun test`, the full check chain, or a live model provider. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**; a source-only audit may establish a defect or impossibility, not runtime success.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

1. **Orientation** — use `get_lease_status`, `get_land_auctions`, `get_observation`, and `get_upcoming_obligations`; verify structures, annual rent, installments, notice/renewal days, scheduled shares, auction windows, and renegotiation requests are visible before deadlines.
2. **Terms and acquisition** — trace `create_lease` with `parcelId`, optional `acres`, `annualRentCentsPerAcre`, `structure`, and `leaseId`, plus public `bid_on_land_auction`; verify fixed/flex/crop-share terms, catalog parcel eligibility, materialized field/parcel state, engine-derived reserves/fees, and duplicate-lease guards. `settleLeaseAuction` is an internal helper called by the public bid handler, not a separate tool.
3. **Rent and renegotiation** — trace `request_rent_renegotiation`, `leaseRentNight`, and `payableLeaseInstallmentCents`; verify day-1/day-215 installments, flex/crop-share exclusion from ordinary rent, accepted/refused offers, parcel rent synchronization, improvement compensation, and shortfall handling.
4. **Notices and renewal** — trace `give_lease_notice` with `leaseId` and `filedDay`, then `terminate_lease`; verify deadline math, caller-supplied filing dates, missed-notice recurrence, Night renewal, immediate termination, and future installment/share cleanup.
5. **Crop-share and flex settlement** — trace `settle_crop_share` with `leaseId` and structure-derived inputs; verify crop-share bushels/price/share/input-cost math, flex revenue/trigger/bonus math, scheduled `crop_share_settlement` items, Night split postings, and whether caller economics can mint or erase value.
6. **Pasture terms** — trace `lease_pasture` with either `acres` + `rateCentsPerAcre` or `animalUnitMonths` + `rateCentsPerAum`; verify mutual exclusivity, AUM-to-acre conversion, field binding/materialization, lease basis, and later rent settlement. Rotation itself belongs to the grazing loop, not this tool.
7. **Profit and repeatability** — complete a notice/renewal or termination cycle and at least one share settlement within 365 days; verify tenant NAV, obligations, and cash reflect the chosen terms, and separate technical support from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Keep scope focused on lease terms and settlement. Specifically verify:

- `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, `src/farmbench/engine/lease-engine.ts#LEASE_TERM_LENGTH_DAYS`, `src/farmbench/engine/lease-engine.ts#LEASE_TERM_START_DAY`, `src/farmbench/engine/lease-engine.ts#LEASE_TERM_END_DAY`, and `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents`.
- `src/farmbench/engine/lease-engine.ts#leaseRentDueToday`, `src/farmbench/engine/lease-engine.ts#cropShareSettlement`, `src/farmbench/engine/lease-engine.ts#leaseStructureSettlement`, `src/farmbench/engine/lease-engine.ts#settleDueCropShare`, and `src/farmbench/engine/lease-engine.ts#CROP_SHARE_KIND`.
- `src/farmbench/engine/lease-engine.ts#flexLeaseRentCents`, `src/farmbench/engine/lease-engine.ts#leaseImprovementCompensationCents`, `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent`, `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`, and `src/farmbench/engine/lease-engine.ts#settleLeaseAuction`; search for live callers of each.
- `src/farmbench/engine/leases.ts#leaseRenews`, `src/farmbench/engine/leases.ts#leaseNoticeRequiredDay`, `src/farmbench/engine/leases.ts#cropShareSettlementCents`, `src/farmbench/engine/leases.ts#missedNoticeRecurrenceDay`, and `src/farmbench/engine/lease-shared.ts#leaseInstallments`.
- `src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents`, `src/farmbench/engine/parcel-transfers.ts#cropShareFiftyFiftyCents`, and `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents`.
- `src/farmbench/tools/registry/leases.ts#leasesToolEntries` and `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`; verify exact public names, required alternatives, aliases, phases, and handler/schema parity.
- `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, and `src/farmbench/engine/finance-system.ts#createFinanceSystem`; verify Night ordering and once-only settlement.
- `src/farmbench/engine/programs.ts#acreageReportKey`; confirm acreage reports are keyed by crop-year/crop/filed acres and cannot silently bind a lease or parcel.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Across the loop, explicitly check caller-trusted rent, bid, bushel, price, share, trigger, and filing-date economics; acre/AUM/bushel unit integrity; duplicate lease/scheduled/notice IDs; shadow registrations; rejection rollback; and recovery across the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit land purchase or sale, production depth on the acres, or marketing except where a lease term directly changes them. The lens is whether lease mechanics are live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/flex-crop-share-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`.
Changed files: `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/systems.ts`.
Resolved since audit: The matching audit confirmed no finding resolved ('None confirmed'); all four lease findings were re-verified against current source, so re-check them directly rather than citing a fix.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) FL-1 - a lease created after an installment day (for example day 216) never pays that year's rent, and `get_lease_status` hides the missed installment; (Medium) FL-2 - rent renegotiations have no per-lease or per-year guard, so stacked accepts farm landlord standing and re-price rent; (Medium) FL-5 - the payable wall misstates crop-share (gross instead of the landlord half) and flex obligations. Prior F1 is not reproduced (the year-stamped notice key wins), but the legacy 3-segment key is still written twice (Low FL-4); id reuse (FL-3) and discarded caller values in `lease_pasture` (FL-6) remain Low.