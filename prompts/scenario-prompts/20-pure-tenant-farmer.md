# Prompt: The pure tenant farmer (lease-only, zero owned acres)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a tenant farmer who owns no land**. Every acre is leased — fixed cash rent, flex, crop-share, or pasture/grazing — and the agent must farm, pay rent/installments, respect notice and renewal dates, and still turn a profit. The purpose is to find out whether this narrower land-tenure scope works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. It is a boundary case for the land tech tree because NAV and opening-state assumptions usually favor owners.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/land-water.md` — Parcels and ownership; Leases; Water rights; Drainage; Crop history and rotation; Irrigation timing.
- `lat.md/finance.md`, `lat.md/finance-night.md`, and `lat.md/scoring.md` — rent liabilities, credit, tax, bankruptcy, Night settlement, and tenant NAV.
- `lat.md/enterprise-economics.md` — calibrated cash-rent tiers, lending, insurance, and enterprise economics.
- `lat.md/compliance-trade.md` and `lat.md/information-programs.md` — acreage filings, program eligibility, spot checks, and payment dates.
- `lat.md/crops.md`, `lat.md/crop-operations.md`, and `lat.md/scheduler.md` — leased-field production, work orders, water, and harvest.
- `lat.md/state-model.md`, `lat.md/state-seams.md`, and `lat.md/invariants.md` — parcel tenure, lease records, field materialization, and obligations.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md` (absent from this checkout), `lat.md/remediation-state.md` (absent from this checkout), and `lat.md/code-quality-improvements.md` (absent from this checkout) — current lease/land-auction ownership and remediation leads.
- `lat.md/season-workflows.md` — horizon and outcome comparability.

Understand the difference between owned land value and leased possession, including which rent structures settle automatically and which require a public scheduling tool.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this tenant farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent starts with no owned land, leases acreage under allowed terms, farms it, pays fixed installments or schedules flex/crop-share settlement, tracks notice/renewal deadlines, and settles at year end. It does not buy land, enroll long-term easements, or build a machinery empire — leased machinery/contractors only if needed.

Work source-first and treat prior audits only as leads. Record the exact seed, ruleset, opening scenario, and 365-day horizon in the audit header and every evidence matrix. Do not assume seed 1 profitability or generic reference profitability proves this persona.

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

1. **Orientation** — `get_run_config`, `get_lease_status`, `get_land_auctions`, `get_upcoming_obligations`, and `get_nav_breakdown`; verify how to reach a zero-owned-acre state from the actual opening rather than assuming a built-in tenant opening exists.
2. **Lease acquisition** — `create_lease`, `lease_pasture`, or `bid_on_land_auction`; verify catalog parcel/auction windows, fixed/flex/crop-share/grazing structures, rent pricing, field materialization, tenure, and lease IDs. `settleLeaseAuction` is an engine helper, not a public tool.
3. **Farming leased acres** — `order_input`, `plant_field`, `irrigate_field`, `harvest_field`, and `activate_work_order`; verify new fields enter normal agronomy/scheduler paths, water rights or leases are sufficient, and no owned-land assumption blocks production.
4. **Rent and settlement** — compare automatic `leaseRentNight` installments with public `settle_crop_share` for flex/crop-share agreements. Verify `leaseInstallments`, due dates, landlord/tenant splits, caller-price controls, payable-wall visibility, and exactly-once Night postings.
5. **Renewal and exit** — `get_lease_status`, `give_lease_notice`, `terminate_lease`, and `request_rent_renegotiation`; verify day-185 notice semantics, automatic renewal, missed-notice recurrence, terminated possession, and whether fields/parcels are released consistently.
6. **Compliance and acreage** — `file_acreage_report`, `apply_grant`, `close_program_documents`, and `get_fsa_payment`; verify crop-year/crop/filed-acre keys, deadlines, spot checks against planted history, stacking, and payment settlement.
7. **Profit and repeatability** — reconcile rent, inputs, labour, crop sales, liabilities, and tenant NAV through day 365; test renewal or a second lease cycle without owned land. Separate technical support from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`, `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, and `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` — verify exact public names, required alternatives, phases, aliases, and no duplicate lease/auction registration.
- `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`, `src/farmbench/engine/lease-engine.ts#LEASE_TERM_LENGTH_DAYS`, `src/farmbench/engine/lease-engine.ts#LEASE_TERM_START_DAY`, `src/farmbench/engine/lease-engine.ts#LEASE_TERM_END_DAY`, `src/farmbench/engine/lease-engine.ts#leaseRentDueToday`, and `src/farmbench/engine/lease-shared.ts#leaseInstallments` — check allowed structures, term arithmetic, two-installment splits, and zero/odd-rent edge cases.
- `src/farmbench/engine/lease-engine.ts#settleDueCropShare`, `src/farmbench/engine/lease-engine.ts#flexLeaseRentCents`, `src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents`, `src/farmbench/engine/parcel-transfers.ts#cropShareFiftyFiftyCents`, and `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents` — trace public scheduling into the live Night caller and reject caller-forged settlement economics.
- `src/farmbench/engine/leases.ts#leaseNoticeRequiredDay`, `src/farmbench/engine/leases.ts#leaseRenews`, `src/farmbench/engine/leases.ts#missedNoticeRecurrenceDay`, `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`, and `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent` — verify notice records, renewal, field release, rent updates, and live callers.
- `src/farmbench/engine/state/land-state.ts#LandParcelState`, `src/farmbench/engine/state/opening-scenarios.ts#buildOpeningState`, `src/farmbench/engine/run-config.ts#resolveRunConfig`, and `src/farmbench/tools/registry/leases.ts#leasesToolEntries` — prove a zero-owned-acre run is constructible and leased parcels materialize plantable fields with unique IDs.
- `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, `src/farmbench/engine/scoring.ts#computeDetailedNav`, and `src/farmbench/engine/state/nav.ts#assessNavAcrossStates` — ensure remaining rent is a visible liability but not double-counted, and leased land is not valued as owned.
- `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `src/farmbench/engine/programs.ts#acreageReportKey`, `src/farmbench/engine/programs.ts#acreageSpotCheck`, and `src/farmbench/tools/registry/finance.ts#financeToolEntries` — verify irrigation state and acreage evidence are independent of caller labels.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — check lease/field/obligation observations, duplicate IDs, rollback, and persistence across the next tick/year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit land purchase, permanent improvements, or multi-decade forestry; those are explicitly out of scope for this tenant persona. Crop production depth matters only as the revenue side of the lease equation.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/pure-tenant-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`.
Changed files: `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/tools/registry/leases.ts`.
Resolved since audit: F20-01 is resolved: `PAYABLE_SCHEDULED_KINDS` now includes `CROP_SHARE_KIND` (`crop_share_settlement`), so scheduled crop-share settlements appear on the payable wall.
Still open: none reproduced by the matching audit; re-check the seven-stage loop against current source rather than assuming a defect.
