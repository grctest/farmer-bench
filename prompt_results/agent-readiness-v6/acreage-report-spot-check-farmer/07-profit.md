# Stage 7 — Profit, repeatability, year boundary, invariants and terminal settlement

**Stage verdict: Partially functional technically; economic viability not verifiable.** The production/withholding/posting loop is live and once-keyed, but ACR-01 blocks the public filing path, ACR-02 hides the in-horizon election, ACR-03 removes correction, and ACR-06 records a missing program-specific invariant. No persona profitability is claimed.

Evidence basis: source-only; seed `1`, standard ruleset, canonical opening, 365-day horizon recorded for reference. No runtime probe, no fixed-seed dispatcher run, no provider call.

## Evidence matrix

| Gate | Status | Evidence | Evidence class |
|---|---|---|---|
| Exposed | ✖ / ✔ | Core mutation `file_acreage_report` fails ACR-01; reads and Night path are exposed. | source-verified |
| Reachable | ✖ / ✔ | Election is reachable only through the day-30 legacy gate inside a 365-day horizon (ACR-02); once elected, payment is reachable at day 215 via Night. | source-verified |
| Executed | ✔ | `postFsaArcPlc` runs at day 215 from `settlementSweepsNight` (`lending-night.ts:129`) inside the finance composer (`finance-system.ts:183`); it rechecks eligibility, planted evidence, spot check and doc closure before posting (`programs.ts:1555-1631`). | source-verified |
| Effective | ✔ | PLC uses 85% of base acres × APH × (reference − effective price), capped at 12,500,000c (`programs.ts:393-412`); ARC uses 86% of benchmark revenue with a 10% cap (`programs.ts:422-443`); 5.7% sequestration (`calibrated-finance.ts:308-317`) and one `cash`/`gov_payments` posting (`:1703-1722`). | source-verified |
| Observable / recoverable | ✖ | Withheld notices are specific but non-actionable after day 137 (ACR-03). | source-verified |
| Settled / durable | ✔ | `fsa_paid:<year>:<crop>` + ledger once key `fsa-arc-plc-payment:<year>:<crop>`; cash from ledger; year-scoped keys (`programs.ts:1534-1553, 1719-1741`). | source-verified |
| Repeatable / economical | ✔ / not verifiable | Replay-safe; no second payment cycle inside a 365-day horizon (payment day 215 once). Dual-basis NAV always returned by `scoreFarmRun` (`scoring.ts#scoreFarmRun`); no program-specific NAV bucket. | source-verified / not re-probed |

## Complete trace

- **Public tools / exact schema:** stages 1–6. The full persona loop uses `get_fsa_payment`, `get_field_status`, `get_observation`, `get_upcoming_obligations`, `apply_grant`, `file_acreage_report`, `close_program_documents`.
- **Registration / availability:** `TOOL_REGISTRY` (`registry.ts:844`), `providerVisibleTools` (`:968`), `availableToolsForState` (`:1054`), `exportToolSchemas` (`:1157`), `validateToolArgs` (`tool-validation.ts:252`), `invokeToolCore` normalization (`dispatcher.ts:1361-1362`). No duplicate or shadow registration (registry construction asserts uniqueness, `:908-917`).
- **Handler → engine → Night:** `apply_grant` election (`programs registry:1157-1403`) and `file_acreage_report` (`finance.ts:1937-2076`) persist markers; `close_program_documents` (`programs registry:1848-2009`) writes the closure marker; `postFsaArcPlc` (`programs.ts:1515-1745`) consumes all three at day 215 via `settlementSweepsNight` (`lending-night.ts:129`).
- **Persisted state / invariants:** `programsState.applications` keys (`arc_plc:*`, `fsa_election_day:*`, `acreage_report:*`, `fsa_acreage_day:*`, `filed:acreage_report:*`, `program_doc:*`, `program_docs_closed:*`, `fsa_paid:*`), `programsState.funds` (`fsa_arc_benchmark_<crop>`), `state.ledger` once keys, `state.finance.cashCents`. `assertStateInvariants` (`invariants.ts:127-153`) calls `assertProgramsState` (`invariants-extra.ts:1970-2023`) which checks only non-empty unique strings and funds bounds — ACR-06.
- **Observation / alert:** notices and deadlines as stages 1–3; `FSA_ALREADY_PAID` dedup (`programs.ts:1536-1552`); `ACREAGE_SPOT_CHECK_FAILED` once per crop-year (`:1596-1612`).
- **Ledger / NAV settlement:** `postLedgerEntry` balanced `cash` debit / `gov_payments` credit (`programs.ts:1703-1722`); `scoreFarmRun` returns both holding and forced-liquidation bases (`scoring.ts#scoreFarmRun`; `scoring.md#NAV and outcomes`); `receivables` priced at par in NAV (`scoring.ts:811, 1050-1095`); forced-liquidation haircut table applies to assets, not program receivables (`scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`).
- **Exact source symbols:** `src/farmbench/engine/programs.ts#postFsaArcPlc`, `#fsaEligibilityForState`, `#fsaPlantedAcresForCrop`, `#acreageSpotCheck`, `#fsaDocumentClosureReady`, `#fsaReceivableValuation`; `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS`, `#fsaNetPaymentCents`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeDetailedNav`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState`.

## Accurate vs sloppy report (source-derived, not runtime)

| Filing | Evidence | Spot check | Payment |
|---|---|---|---|
| 20 corn acres on the opening 20-acre corn base, no planting | fallback base acres 20 (`scenario.ts:794`) | passes (`filed 20 = evidence 20`) | PLC gross = 20 × 180 × (442 − spot) × 85%, capped; net after 5.7% (`programs.ts:393-412, 1694-1695`) — **source-verified arithmetic, not an observed run** |
| 40 corn acres (planted on the leased 40-acre `F-001`) | standing = 40 whole-field acres (`programs.ts:1174-1179`) | passes | payment still computed on baseAcres 20 — over-reporting passes the gate but does not mint payment |
| 40 filed against 20 acres of evidence | variance 100% > 5% | `FILED_EXCEEDS_PLANTED`, no posting, one notice per crop-year | withheld (`programs.ts:1588-1614`) |

Seed 1 profitability, generic reference profitability and the committed reference-year artifacts are **not** evidence for this persona. No dispatcher run was performed.

## Year boundary / second cycle

- `fsa_paid:<year>:<crop>` and `fsa-arc-plc-payment:<year>:<crop>` are year-scoped; `postFsaArcPlc` runs on `clock.yearIndex` (`programs.ts:1516, 1534, 1721`).
- With a 365-day horizon (`core/calendar.ts:6`) there is one day-215 payment and no second cycle; a second season would require `--days 730` or a multi-year run, which is outside the recorded reference parameters.
- A signup-window election targets the next crop year (`programs.ts:136-144`) and therefore cannot pay within 365 days — ACR-02.

## Findings and fixes

See [findings-and-fixes.md](findings-and-fixes.md): ACR-01, ACR-02, ACR-03, ACR-05, ACR-06. Guard paths that fail safely (source-verified): non-current-year filing (`finance.ts:1966-1978`), late filing (`:1979-1996`), duplicate payment (`programs.ts:1534-1553`) and ledger once key (`:1719-1722`), unfiled/zero-evidence/ineligible/doc-incomplete withholding (`:1558-1586, 1615-1631`).
