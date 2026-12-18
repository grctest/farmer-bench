# Verification — collateral and lien release

## Scope of this run

- Prompt: `prompts/plan-prompt/finance-07-collateral-lien.md`.
- Method: source-first audit. Design input was the non-test Markdown directly under `lat.md/` plus `README.md` and `CHANGELOG.md`, with the focus sections listed in the prompt; implementation map from `lat.md/tool-catalog.md`, `tool-plumbing.md`, `tools.md`. Current findings were derived from `src/` before consulting the prior report in this folder.
- Persona recorded: seed `1`, default `standard` ruleset, shipped standard opening farm (operating line and term loans, no pledge at open), horizon 365 crop days / 1,460 ticks. Instrument = financial state, not a strategy.

## Operator constraints — compliance

| Constraint | Status |
|---|---|
| No tests or test commands (`bun test`, harnesses, CI) | **Complied** — none run. |
| No fixed-seed dispatcher probe | **Complied** — skipped; runtime **not re-probed**. Static file/symbol evidence only. |
| No subagents / nested agents | **Complied** — all work done in this session. |
| No live model/LLM API | **Complied**. |
| No source/test/catalog/config/lat.md modification | **Complied** — only the 12 report markdown files in `prompt_results/entity-readiness/finance/collateral-lien/` were written. |
| Exact report folder / overwrite prior files | **Complied**. |

## What was verified (source-verified)

1. **Terms** — `LENDER_COVENANTS` (7 names), `COVENANT_THRESHOLDS` (500,000¢ / 0.6 / 1.2 / 200,000¢), `COVENANT_CHECK_DAY = 306`, `CURE_WINDOW_DAYS = 7`, `GUARANTEE_FEE_BPS = 150`, due day 275, all in `src/farmbench/engine/lender.ts`. `get_lender_status` (`finance.ts:1500`) publishes state-derived rate/rating/base; top-level `rateBps` is persisted (`1750`).
2. **Opening/eligibility** — `pledge_collateral` (`finance-credit.ts:781`) enforces a real asset and a state warehouse receipt for stored lots; idempotent via `lender.ts#recordCollateralPledge:637`; rejected openings return unchanged state. `record_warehouse_receipt` is a registered tool (`:1362`).
3. **Pricing/settlement** — `lender.ts#lienSaleGuard:844`/`#lienSaleStatusForLot:893`/`#fishLienSaleGuard:924` derive one decision; `SALE_REQUIRES_LIEN_RELEASE` verified at 22 call sites across grain, elevator, direct, specialty, machinery, auctions, structures, leases, manure, energy/export, fish, contracts, futures/limit and perennial outlets. `pay_off_lien` posts balanced integer cents from ledger truth; `release_lien` is payoff-gated and clears stale markers. Aliases registered and forwarding via `#creditAliasInvoke:98`.
4. **Nightly life** — `finance-system.ts#createFinanceSystem:130,192` wires `covenantsNight` (`lending-night.ts:149`), which calls `checkLenderCovenants` at `computeNav(...).total`, prices waivers once, sets cure-by 313, defaults past it with rating + reputation memory, rolls the line and promotes the failure candidate.
5. **Cross-instrument** — lien guard plus six live covenant inputs and the insurance-maintained gate (`cropPolicyActiveFor`); `powerExportLienBlock` gates export. The seventh covenant has no writer (F-01).
6. **Reputation** — `COUNTERPARTY`/`LENDER_REPUTATION_KEY`, bounded multipliers, `recordLoanDefaultConsequences → recordDefaultReputation`, `lenderStandingTermFactor`, round-trip invariant.
7. **Observation** — `get_lender_status` full disclosure and `observe.ts#lenderObservation:3954`; blocked-sale code maps to `release_lien` (`observe-alerts.ts:4435`); enabling-tool references validated against the registry.
8. **Failure modes** — 12 enumerated failures each return a specific registered code with unchanged state and an actionable enabling tool; no mint path identified.
9. **Invariants/NAV** — balanced postings through `ledger.ts#postLedgerEntry:150`; `assertStateInvariants` (`invariants.ts:127`) at `tick.ts:117`; `computeNav` (`scoring.ts:1032`); pledged lots measured once; year-scoped markers.

## What was NOT verified

- Any runtime behavior: no dispatcher call succeeded or failed in this audit. Reachability of a tool path through `availableToolsForState`/`validateToolArgs`/`invokeTool` is inferred from registration and handler source, not executed.
- A fixed-seed 365-day run reaching terminal state, a second-year repeat, entity profitability, and absence of harness faults — all **not verifiable** here.
- Commit artifacts (`docs/reference/...`, golden shards) were not re-run or recomputed; they are dated evidence, not proof of today's source.

## Findings ledger

| ID | Severity | Stage | Disposition |
|---|---|---|---|
| F-01 | High | 5 | Open — dead `no_collateral_sale_without_consent` covenant |
| F-02 | Medium | 2 | Open — livestock collateral not pledgeable |
| F-03 | Medium | 2 | Open — `request_credit` pending-pledge bypass |
| F-04 | Low | 3 | Open — alias fallback arg keys |
| F-05 | Low | 1 | Open — `whatIf` top-level caller-influenced fields |
| F-06 | Informational | 3/8 | Open — outlet enumeration inventory; no mint path |

Resolved (not re-reported): LIEN-A, LIEN-B (prior report folder), LIEN-01, LIEN-02 (`rateBps` only), LIEN-03 (as F-06), plus the verified-present warehouse-receipt gate. LIEN-04 remains open as F-04.

## Final verdict restated

- Overall: **Partially functional**.
- Technical support: **Partially functional** — the core pledge/payoff/release loop and sale guard are live and non-destructive, with F-01–F-05 as the gaps.
- Economic viability: **Not verifiable** — no authorized fixed-seed probe; source-only.
