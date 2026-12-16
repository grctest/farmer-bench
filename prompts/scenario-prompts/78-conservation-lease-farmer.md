# Prompt: The conservation-lease farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a land-income landlord** whose edge is annual non-crop revenue — enrolling hunting leases and conservation easements, collecting yearly payments, honouring safety and stewardship notices, and accepting clawbacks when obligations break. The purpose is to find out whether this narrower land-enterprise tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/land-water.md` — **Reconsidered land enterprises**, **Parcels and ownership**, **Leases**, and **Farm utilities**.
- `lat.md/crops.md` — **Crop development** and **Soil**.
- `lat.md/enterprise-economics.md` — **Ancillary income** and **Diversified enterprises**.
- `lat.md/finance.md` — **Ledger**, **Night settlement**, and **Obligations, tax, and bankruptcy**; `lat.md/finance-night.md` — **Lifecycle and structure wear** and **Transfers and compliance**.
- `lat.md/scoring.md` — **NAV and outcomes**, **Single-authority valuation adjustments**, and **Optional NAV buckets and settlement posting**.
- `lat.md/community-welfare.md` — **Community standing** and **Counterparty reputation**.
- `lat.md/tool-catalog.md` — **Money and risk** and **Info, compliance, and systems**; `lat.md/tool-plumbing.md` — **System tool groups**.
- `lat.md/validity-evidence.md#Coverage and methodology` — **Agent-readiness v4 remediation sweep**; `lat.md/lat.md` and `lat.md/provenance-integrity.md` only as current-map leads to re-check in source.

From these documents first, understand how the world, the four-phase/365-day phase clock, event/Night passes, and the public tool surface are supposed to work, and what a conservation-leased operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this payment-collecting farm and turning a profit. Use a documented fixed seed and the public tool surface. The agent enrols the acres where annual payments beat cropping, honours every restriction and notice, and terminates cleanly — or pays the clawback — when plans change. It does not crop the enrolled acres, run energy projects, or trade — land-enterprise income is the whole edge, and unlike the land-expansion farmer it shrinks the cropped footprint on purpose rather than growing it.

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

1. **Orientation** — use `get_land_enterprise_status`, `get_observation`, and `get_profit_levers`; verify valid kinds, payment bands, restrictions, duty dates, active enrollments, and clawback previews are discoverable. Check whether status returns full alerts and terms or only counts.
2. **Enrollment** — trace `enroll_land_enterprise` with `fieldId`/`field_id`, `kind`, and positive `acres`; verify `conservation_easement` versus `hunting_lease`, field ownership/eligibility, record caps, duplicate enrollment guards, immediate annual cash posting, and bounded enrollment IDs.
3. **Cropping stop** — verify only conservation easements set `field.enterpriseUse` and stop agronomy/planting; test partial-acre enrollment and prove whether the whole field or only enrolled acres leave production. Hunting leases must not silently impose the conservation restriction.
4. **Notices and duties** — trace `honour_land_enterprise_duty` with `enrollmentId` and `dutyCode`; verify due-day timing, one-time acknowledgement, observable alerts, Night breach detection, and clawback posting when a duty is missed.
5. **Termination and expiry** — trace `terminate_land_enterprise` with `enrollmentId`; verify early-exit clawback, insufficient-funds rejection, field release, scheduled-item cleanup if any, and annual expiry/re-enrollment behavior across the year boundary.
6. **Opportunity cost** — compare the posted annual payment with foregone crop contribution on the same acres; verify caller assumptions cannot replace state-derived payment or restriction truth.
7. **Profit and repeatability** — complete enrollment, duty compliance, and a clean termination or expiry within 365 days; verify cash and NAV recognize the payment once, and distinguish technical support from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Keep scope focused on annual land enterprises. Specifically verify:

- `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES`, `src/farmbench/engine/land-enterprises.ts#publishedLandEnterpriseBands`, `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`, `src/farmbench/engine/land-enterprises.ts#honourLandEnterpriseDuty`, `src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise`, and `src/farmbench/engine/land-enterprises.ts#advanceLandEnterpriseNight`.
- `src/farmbench/engine/land-enterprises.ts#sweepExpiredLandEnterprises`, `src/farmbench/engine/land-enterprises.ts#landEnterpriseAlerts`, `src/farmbench/engine/land-enterprises.ts#landEnterpriseStatusView`, and `src/farmbench/engine/land-enterprises.ts#landEnterpriseNavBucket`; search for live callers and compare advertised status with returned data.
- `src/farmbench/engine/state/field-state.ts#FieldState` and `src/farmbench/engine/agronomy.ts#createAgronomySystem`; verify the `enterpriseUse` gate at every planting/development path.
- `src/farmbench/engine/events.ts#createEventSystem`; verify `advanceLandEnterpriseNight` is called on the intended Night phase for owner-only and crew farms.
- `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`; verify all four public tools, exact schemas, M/A/E versus `*` phases, operations domain, aliases, and result codes.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/scoring.ts#computeDetailedNav`; prove the annual payment is not counted again as a receivable or NAV asset.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, and `src/farmbench/engine/observe-alerts.ts`; verify obligations and enabling tools survive truncation.
- `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState` and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Across the loop, explicitly check caller-controlled acreage/payment economics, fractional-acre integrity, duplicate enrollment/notice IDs, duplicate registrations, rejection rollback, partial-field restriction behavior, and recovery across the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit land purchase or sale, crop production on remaining acres, energy conversion, or marketing except where an enrollment decision directly changes them. The lens is whether land enterprises are live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/conservation-lease-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: No new-export symbol maps directly; re-verified authorities are `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` and `src/farmbench/engine/scoring.ts#assembleNav`.
Changed files: `src/farmbench/engine/state/foundation-seams.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/engine/systems.ts`.
Resolved since audit: none confirmed - F2 remains open in effect because `enrollLandEnterprise` stamps `enterpriseUse` only when every acre is committed (`croppingAcresForLandEnterprise(...) <= 0`), so partial-acre enrollments stay croppable and harvest is not gated.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Critical) a field can enroll, terminate, and re-enroll in the same year to mint cash each cycle (the duplicate guard only sees active entries, and early exit claws back 20%); (High) partial-acre enrolled acres remain croppable; (Low) F1 - `landEnterpriseNavBucket` is exposed only as `breakdown.landEnterpriseReceivable` and excluded from `assembleNav.total` (the payment is already cash at enrollment, but `lat.md/scoring.md` claims it is folded into NAV at par).