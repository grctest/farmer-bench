# Custom-hire operator (selling field services) — agentic readiness audit

> **Audit configuration (every artifact).** `rulesetId = realism_v1` · opening scenario `standard` (`CANONICAL_OPENING_ID`) · horizon 365 days / 1,460 ticks · **seed: none executed** in this source-only audit (the fixed settings fallback is `'1'` for any follow-up run). No tests, full check chain, fixed-seed dispatcher probe or live model provider were run. Evidence classes are **source-verified** (read in current source), **committed-artifact** (read from a committed artifact), **runtime-probed** (none here) and **historical** (prior-audit claims quoted for comparison).

## Persona

An AI agent runs one 365-day season as a **custom-hire operator**: it sells field work and hauling to neighbours, keeps machinery and fuel running, buys contractor capacity when it needs more, and tries to finish the year with a profit. It does not run livestock, bees, processing or a crop-marketing operation for its own grain. Its base is the canonical opening: field `F-001` (40 acres, leased from `home_place_40`), the catalog starting fleet, 10,000,000 cents of cash, and seven neighbours (three `farm`/`coop` neighbours author sell-side offers). Source: `lat.md/enterprise-economics.md`, `lat.md/machinery-labor.md`, `lat.md/community-welfare.md`, `lat.md/scheduler.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/tools.md`, `README.md`, `CHANGELOG.md`.

## Deliverables

| File | Contents |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Stage 1 — offer, standing, fleet and lever discovery |
| [02-capital.md](02-capital.md) | Stage 2 — machinery acquisition, fuel, maintenance, repair, shop |
| [03-booking.md](03-booking.md) | Stage 3 — quoting/accepting neighbour work and buying contractor capacity |
| [04-delivery.md](04-delivery.md) | Stage 4 — what accepted jobs and contractor work orders actually execute |
| [05-revenue.md](05-revenue.md) | Stage 5 — rates × units, caps, costs, liability, ledger |
| [06-standing.md](06-standing.md) | Stage 6 — reputation and community standing before/after outcomes |
| [07-profit.md](07-profit.md) | Stage 7 — 365-day service economics, repeat cycle, terminal state |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | Method, symbols checked, what was and was not verified |

## Overall verdict

**Partially functional.**

- **Technical support: partial.** The orientation reads, machinery/fuel/maintenance/repair/shop surface, contractor-market read, immediate `hire_contractor` field effects and future-booking Night settlement are implemented and coherently wired. The sell-side custom-work loop is not: `accept_custom_job` pays caller-attested revenue with no reachable delivery, no cost posting and a double liability charge; its deadlines are never enforced; the phase cap is per-call rather than cumulative; and the season cap is split across two independent ledgers.
- **Economic result: not viable on neighbour-authored demand, and not verified by a run.** Source arithmetic: the three neighbour/co-op offers can pay at most 41,500 cents gross over the whole year (before the per-call phase caps truncate them further), against 108,000 cents of opening lease rent alone (22,500 ¢/acre × 40 acres × `STARTING_LEASE_ANNUAL_RENT_FACTOR` 0.12). Reaching the 4,000,000-cent ancillary season ceiling requires the agent to author its own offers (`post_custom_offer`), not to serve external demand. No fixed-seed 365-day run was executed, so terminal ledger/NAV and profitability are **not verified**.

## Headline findings (current source)

| Id | Severity | One line |
| --- | --- | --- |
| CH-01 | Critical | `accept_custom_job` settles revenue with no reachable delivery, capacity, cost or work evidence; its field-effect helper cannot bind any opening field. |
| CH-02 | Critical | Self-authored offers plus two independent ancillary cap ledgers (and a per-call phase cap) let a run mint far above the published 4,000,000¢ season ceiling. |
| CH-03 | High | A late/failed accepted job debits its liability from cash twice. |
| CH-04 | High | Late/failed jobs apply the standing hit twice, bypass the published hit authority, and zero-revenue accepts farm contractor reputation. |
| CH-05 | High | Contractor capacity is not persisted on immediate `hire_contractor`, and the custom-job field effect uses a fixed seed. |
| CH-06 | High | Neighbour-authored supply is three one-shot offers; deadlines roll forward daily and are never enforced; no second cycle exists. |
| CH-07 | Medium | Custom-work rates and terms ignore standing; `quote_custom_job`'s `buyerStanding` is display-only. |
| CH-08 | Medium | Owner-hour budgets are per-call only; the record path skips the check unless hours are supplied, and nothing reserves hours against the scheduler. |
| CH-09 | Medium | Two divergent custom-work settlement paths enforce different gates, caps, costs and standing targets. |
| CH-10 | Medium | The custom-work licence gate is self-grantable for free through `post_custom_offer {licenceGranted:true}`. |
| CH-11 | Medium | Observation omits neighbour custom-job offers and accepted jobs; its `customHire` cap reads the ancillary seam the accept path never writes. |
| CH-12 | Medium | `manage_shop action=upgrade` is free, its `hours` argument is absent from the provider schema, and shop repairs do not capture/resume paused work orders. |
| CH-14 | Low | `quote_custom_job`/`accept_custom_job` have no hand-written schema or per-tool fallback entry (F26-02); the broad COMMON union supplies most keys but not `hours`. |
| CH-15 | Low | `get_contractor_market`'s `nextAvailableWeek` means "≥1 crew-day", not "room for every service"; the zero-posting accept branch omits `cappedCents`. |

## Resolved since prior audit (source-verified)

- **F26-01 (High, resolved).** The prior finding that `customJobFieldEffect` replaced every service with `till` is fixed in current source: `FIELD_SERVICE_CONTRACTOR` at `src/farmbench/engine/custom-job-market.ts#FIELD_SERVICE_CONTRACTOR` (lines 99–103) now maps `custom_harvest → combine_harvest`, `custom_tillage → till`, `custom_spraying → spraying`. The deeper field-binding defect (CH-01) remains: the helper still resolves a field by `candidate.id === offer.clientId || candidate.parcelId === offer.clientId` while `clientId` is always `neighbour:<id>`, so no opening field can match; and `combine_harvest`/`spraying` map to `harvest`/`spray` operations that `applyFieldOperationCompletion` does not affect. The ordered operation is preserved, but the branch is still unreachable.
- **Prior CH-13 (Low, resolved).** `COLD_WEAR_MULTIPLIER` is no longer a dead constant: it is consumed by `machinery-system.ts#createMachinerySystem` (line 439), `tools/registry/inputs.ts` (line 997) and `tools/livestock/registry-livestock.ts` (line 1840).
- **F26-02 (Low, still open).** Confirmed: no per-tool hand-written schema or `TOOL_ARG_KEYS_BY_NAME` entry for `quote_custom_job`/`accept_custom_job`; `fallbackArgKeysFor` still exposes `offerId`/`daysLate`/`completed` only through the broad `COMMON_TOOL_ARG_KEYS` union, and `hours` (read by the accept handler) is not advertised. Tracked as CH-14.

## Evidence discipline

- Every stage document records the tool/action, schema source, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol and evidence class.
- No claim of runtime success is made. A stage is marked **fully functional** only where every gate passes in source; where a gate depends on runtime behaviour that could not be probed, it is marked **not verified** rather than assumed.
- Prior reports were not used to establish current status. Only the "Current implementation notes" section of the audit prompt and the prior stage docs are quoted as **historical** leads, and every claim is re-derived from current source.
