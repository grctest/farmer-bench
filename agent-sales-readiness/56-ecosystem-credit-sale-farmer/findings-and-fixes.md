# Findings and fixes — ecosystem-credit-sale farmer

Severity-ranked findings from a source-verified audit of the ecosystem-credit sales/valuation loop. Every section-4 symbol and every helper named by the design docs was opened in source and its callers traced across `src/` and `tests/`; dispatcher routes, work-order/night wiring, settlement, scoring and simulation systems were checked. The shared brief predicted `EIO reading .../rng.ts` probe failures; in this run the fixed-seed probe **did** execute, so its real observed values are recorded (F-11/F-12) and no outcome was fabricated. No live model provider was invoked. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Auto-settlement path is unwired in the default `standard` ruleset: verified credits expire without payment. | 4, 6, 8 |
| F-02 | **Critical** | No scored NAV bucket for credits; `ecosystemCreditsNavCents` has no caller. | 7, 8 |
| F-03 | **High** | Every catalog contract outlives the 365-day horizon, so auto-settlement/expiry cannot fire in a season. | 4, 6, 8 |
| F-04 | Medium-High | Clawback debits cash but never reduces buyer standing or reputation. | 5 |
| F-05 | Medium-High | `buildObservation` exposes only a verified-record count; no programs, evidence, credit units, terms or enabling tool. | 1 |
| F-06 | Medium | Live expiry mutates status and notices only — no cash, receivable or NAV cleanup. | 6 |
| F-07 | Medium | Generic schemas advertise an ignored `priceCents`; caller controls uncertainty and reversal knobs. | 1, 2, 3, 5 |
| F-08 | Medium | `get_ecosystem_markets` keeps reporting credit `navCents` after cash settlement (double-count view). | 3, 7 |
| F-09 | Medium | No ecosystem-credit driver or committed seed-1 artifact; the year baseline never sells a credit. | 8 |
| F-10 | Low | Invalid caller `measurementUncertaintyPct` reaches verification and throws an uncaught `RangeError`. | 2 |
| F-11 | Info (works) | Manual loop verified end-to-end by seed-1 probe: evidence gate, fee, cash payment, clawback, price rejection, double-pay guard. | 1–5, 8 |
| F-12 | Info (works) | Fixed-seed probe **ran** (brief's EIO not reproduced); real values recorded, no live provider used. | all |
| F-13 | Low | `validity-evidence.md` baseline prose disagrees with the committed artifact on seed profitability. | 8 |

---

## F-01 — Critical — auto-settlement is unwired in the default ruleset

- **Evidence:** `catalogSystemOptions` (`src/farmbench/engine/systems.ts:68-100`) returns `ecosystemPrograms: catalog.ecosystemMarkets.programs` only inside the `rulesetId === 'realism_v1'` branch (`:96-98`); the `standard` branch (`:78-82`) returns only `climateCatalog`. The dispatcher invokes it with `run.state.runConfig?.rulesetId ?? 'standard'` (`src/farmbench/runner/dispatcher.ts:388-391`) and the facade at `src/farmbench/engine/facade.ts:242`; `README.md:13` names `standard` as the leaderboard default. The chain `createStandardSystems` (`systems.ts:190-197`) → `createFinanceSystem` (`finance-system.ts:90-99`) → `financialLifecyclesNight` (`src/farmbench/engine/finance/lifecycle-night.ts:25-34`) → `advanceFinancialLifecycles` therefore passes no programs, so `financial-lifecycle.ts:230` sets `programs = []`, the `program !== undefined` guard at `:241-244` fails, and verified records fall through to the notice-only expiry branch at `:285-300`. The only test of the paying branch injects programs explicitly (`tests/unit/engine/supply-shock-lifecycle-expiry.test.ts:454-458`). [[lat.md/architecture#Rulesets and comparability]] [[lat.md/simulation#Tick ordering]]
- **Effect:** an agent that waits for the advertised automatic contract-end settlement receives **no cash at all** in a normal run; the record simply becomes `expired` with an `ECOSYSTEM_RECORD_EXPIRED` notice. Manual settlement still pays, so the two paths are not double-paying — the auto path is a no-payment dead end. This is the prompt's suspected seam, confirmed.
- **Fix:** return `ecosystemPrograms` from `catalogSystemOptions` for every ruleset (`systems.ts:78-99`), keeping the rest of the standard comparability contract unchanged; add a dispatcher-level regression test that asserts `settledEcosystemIds` and a cash delta on a short synthetic expired verified record in `standard`.

## F-02 — Critical — no scored NAV bucket for credit value

- **Evidence:** `ecosystemCreditsNavCents` (`src/farmbench/engine/ecosystem-markets.ts:330-344`) is described in its own doc comment as "for a scored NAV bucket" but a caller trace finds no usage in `src/` or `tests/`. A precise scan of `src/farmbench/engine/scoring.ts` has zero `ecosystem` matches: `RawNavSums` (`:326-391`) and `NavBreakdown` (`:400-460`) include `cash` (`:372`,`:421`) but no credit line; `environmentalQualityCents` (`:321-323`, breakdown `:268-317`) covers structure/soil/standing/honey only. `get_ecosystem_markets` exposes `navCents` in a read-only tool (`advanced-systems.ts:184-203`), not in `scoreFarmRun` (`:596`) or `computeNav` (`:477`). [[lat.md/scoring#NAV and outcomes]]
- **Effect:** verified-but-unsettled credits contribute exactly zero to the score the agent is ranked on, so the persona cannot improve its NAV by generating and verifying credits unless it also manually settles them to cash. The dedicated aggregate helper is dead code.
- **Fix:** add an `ecosystemCredits` bucket to `RawNavSums`/`NavBreakdown`, populate it from `ecosystemCreditsNavCents` for verified unsettled records, give it holding/forced-liquidation haircuts, include it in `assembleNav`'s total (`:420-438`), and add a fixed-seed credit-vs-control NAV counterfactual.

## F-03 — High — contracts cannot reach term inside a 365-day season

- **Evidence:** catalog `contract_years` are 3, 5 and 5 (`src/farmbench/catalog/data/ecosystem-markets/programs.json:10,28,46`); `ecosystemEnrollmentRecord` sets `endsYearIndex = yearIndex + contract_years` via `addYears` (`ecosystem-markets.ts:113-117,501-506`). Seed-1 probe record `ECO-0-1-1` started at `yearIndex:0` with `endsYearIndex:5`. Both `expireEcosystemRecordsForState` (compliance night, `compliance.ts:225-233`) and the finance sweep (`financial-lifecycle.ts:233`) key exclusively off `ecosystemRecordExpired` (`:369-381`). [[lat.md/simulation#Absolute day and horizons]]
- **Effect:** no shipped program can ever expire or auto-settle within the benchmark horizon, so the persona cannot observe or profit from the automatic path even after F-01 is fixed; the mechanic is only reachable by unit tests that fabricate a short end date.
- **Fix:** add at least one 1-year program (with catalog provenance), or make enrollment end dates horizon-aware; add a seeded assertion that a record actually transitions to `expired`/`settled` within 365 days.

## F-04 — Medium-High — clawback debits cash but never touches buyer standing

- **Evidence:** `cancel_ecosystem_enrollment` (`src/farmbench/tools/registry/programs.ts:665-757`) calls `cancelEcosystemEnrollmentRecord` (`:700`), posts `fines debit / cash credit` (`:716-733`) and returns `clawbackCents` (`:743-754`), but contains no call to `reputation.ts#recordSaleReputation` (`:154-160`) or `adjustReputation` (`:119`). A caller scan finds reputation updates in `markets.ts:539`, `advanced-systems.ts:541`, `logistics.ts:894`, `marketing-contracts.ts:918` and livestock/coop/community paths — never in ecosystem-markets or the ecosystem tools. The probe's clawback result had no standing field. [[lat.md/community-welfare#Counterparty reputation]]
- **Effect:** an early exit costs cash (probe: −50,400 cents, 2× the 25,200-cent payment) but leaves buyer trust and all reputation-adjusted prices/terms unchanged, so the persona's standing-risk hypothesis is false.
- **Fix:** assign a credit-buyer counterparty id and call a reputation update in the cancel handler after the ledger post, then feed that score into credit pricing/terms and expose `buyerStandingAfter` in the tool result and observation.

## F-05 — Medium-High — orientation cannot discover the credit business

- **Evidence:** `Observation.externalities.ecosystemCredits` (`src/farmbench/engine/observe.ts:736`) is set to the number of verified records in `buildObservation` (`:906-918`); a full scan of `observe.ts` finds no other ecosystem reference, hence no program list, evidence status, credit units, payment terms, ecosystem alert or `enablingTool`. `get_ecosystem_markets` exists (`advanced-systems.ts:172-207`) but nothing points the agent to it; `input-schema-fallbacks.ts` has no ecosystem entries (`:11,254,389-393`), and the committed schemas in `docs/reference/tools/ecosystem-markets{,-2,-3,-4}.json` have no `required` fields. [[lat.md/tools#Observations]] [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** an agent relying on the standard observation loop cannot perceive enrollable programs, pending evidence, issued credits or settlement state, and cannot learn the prerequisite `file_log_entry` action from any alert; it must guess the tool chain.
- **Fix:** add a structured `ecosystem` view and labelled opportunities/alerts to `buildObservation` with `enablingTool` hints, and add narrow per-tool fallback-schema entries for the five ecosystem tools.

## F-06 — Medium — expiry is status/notice-only in the live path

- **Evidence:** `expireEcosystemRecords` (`ecosystem-markets.ts:384-404`) is live via `expireEcosystemRecordsForState` (`:407-433`) ← `sweepComplianceFilings` (`compliance.ts:225-233`, call at `:230`) ← `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:88-104`, call at `:99`) ← `finance-system.ts:118`. The state-backed hook only rewrites `records` and appends an `ECOSYSTEM_RECORD_EXPIRED` notice (`:418-432`): no ledger post, no `creditsIssued` write-down and no cash/NAV effect. The paying expiry branch exists only in `financial-lifecycle.ts:236-283` and is disabled by F-01. Night ordering is correct (`finance-system.ts:99` before `:118`), so verification is about the missing economic leg, not a race.
- **Effect:** an expired record carries no accounting consequence; if it was never manually settled, its verified credit value silently disappears from the read view without cash.
- **Fix:** in `expireEcosystemRecordsForState`, zero `creditsIssued` and post either the term payment (with programs supplied) or an explicit unsettled-expiry write-off, guarded by the shared `note:'credits settled'` marker.

## F-07 — Medium — misleading price schema and caller-controlled haircut knobs

- **Evidence:** `settle_ecosystem_credits` reads only `recordId` (`advanced-systems.ts:1446`) and computes `ecosystemCreditPaymentCents(program, record.creditsIssued)` (`:1469-1472`), so the `priceCents` key advertised in `docs/reference/tools/ecosystem-markets-4.json` is ignored (good for anti-mint). However `enroll_ecosystem_market` forwards caller `measurementUncertaintyPct` into the record (`advanced-systems.ts:1295-1303`) and `cancel_ecosystem_enrollment` forwards caller `reversalPct` (`programs.ts:704`) into `ecosystemPermanenceClawback` (`ecosystem-markets.ts:482-497`). `input-schema-fallbacks.ts` exposes these through broad generic keys rather than narrow definitions.
- **Effect:** callers cannot set a minting price (verified), but an agent can self-harm by setting uncertainty to 100 (zero credits) or `reversalPct` to 100 on a mature record (full clawback), and the schema implies a price control that does not exist.
- **Fix:** remove `priceCents` from ecosystem settlement tool schemas, add narrow argument definitions, validate/clamp uncertainty and reversal at the tool boundary, and echo the engine-derived quote in the result data. [[lat.md/tool-catalog]]

## F-08 — Medium — settled credits still reported as off-balance-sheet NAV

- **Evidence:** `get_ecosystem_markets` computes `navCents` from `ecosystemNavCents` for every record without checking `note` (`advanced-systems.ts:184-203`); the helper itself only checks `status === 'verified'` (`ecosystem-markets.ts:451`). Probe: after settlement posted +25,200 cents to cash, the tool still returned `navCents:11200`, `totalNavCents:11200` (11,200 = 25,200 − 14,000 registry fee).
- **Effect:** the read view implies credit value is still outstanding after it has been paid; if that view is ever wired into scoring (F-02), the same value is counted in both cash and credits.
- **Fix:** set `navCents` to 0 (or add `settled: true`) for records with `note:'credits settled'` in `advanced-systems.ts:184-203`, and document the cash-bucket hand-off.

## F-09 — Medium — no ecosystem driver or baseline evidence

- **Evidence:** a precise scan of `src/farmbench/runner/scripted.ts` finds zero ecosystem references; `docs/reference/scripted-year-baseline.json` records only the grain script (seed-1 profitCents `240167`, one harvested lot). No `createRun` → `invokeTool` ecosystem scenario is committed, and [[lat.md/agent-readiness#Sales and valuation prompts]] says the sales prompt set has not been run into artifacts. A seed-1 probe exists only in this audit's narrative (F-11/F-12).
- **Effect:** there is no reproducible full-season evidence that credit value reaches cash, NAV or standing, and no regression guard for the two-path comparison or for double-payment across a year.
- **Fix:** add `scripted_ecosystem_credit_year` with manual and auto arms, commit a fixed-seed artifact with cash deltas, `settledEcosystemIds`, NAV and standing, and assert exactly one payment per credit.

## F-10 — Low — invalid uncertainty throws at verification

- **Evidence:** `enroll_ecosystem_market` stores `numberArg(input,'measurementUncertaintyPct',0)` without a range check (`advanced-systems.ts:1295-1303`); `ecosystemEnrollmentRecord` does not validate it (`ecosystem-markets.ts:102-135`); `verifyEcosystemCreditsFromState` reads it back (`:310-312`) and `ecosystemCreditUnits` throws `RangeError` for values outside `[0,100]` (`:88-94`). The verify handler (`advanced-systems.ts:1374-1431`) has no try/catch.
- **Effect:** a malformed enrollment value turns verification into an uncaught tool error instead of a clean domain rejection, giving the agent no corrective signal.
- **Fix:** validate/clamp the field in the enroll handler and wrap the verify call in a try/catch returning `VALIDATION_ERROR` with the offending field.

## F-11 — Info (works) — manual credit loop genuinely settles real cash

- **Evidence:** seed-1 dispatcher probe (ran): `file_log_entry` → `LOG-0-1-1` (`filedByAgent:true`); enroll `ECO-0-1-1` fee −14,000 cents (`advanced-systems.ts:1320-1346`); evidence-gated verify issued 14 credits (`ecosystem-markets.ts:277-327`, probe `accepted:true`); settle paid 25,200 cents (`advanced-systems.ts:1469-1512`, cash +25,200); cancel clawed back 50,400 cents (`programs.ts:700-754`, cash −50,400). Caller-supplied price is ignored (`:1446,1469-1472`), and `note:'credits settled'` (`advanced-systems.ts:1455,1493`; `financial-lifecycle.ts:237`) prevents double-payment. All steps match `postLedgerEntry` balance updates and `accountBalanceCents` write-back. [[lat.md/finance#Ledger]]
- **Effect:** the evidence gate, registry fee, cash posting, engine pricing, clawback debit and double-pay guard are real, not advisory or notice-only; this is the passing core of the audit.
- **Fix:** none required. Preserve these mechanics when fixing F-01–F-08 and add regression tests around the probe's exact numbers.

## F-12 — Info (works) — fixed-seed probe availability (EIO not reproduced)

- **Evidence:** `/workspace/.tools/bun -e` with `createRun({seed:1})` → `createSession` → `invokeTool` executed successfully; observed envelopes included `get_fields` (`F-001`, 40 acres), `get_ecosystem_markets` (`records:[]`, `totalNavCents:0`), and all five ecosystem calls listed in F-11. The brief's predicted `EIO reading .../src/farmbench/core/rng.ts` and shared-mount `Input/output error` did **not** reproduce in this run; no result above is inferred from a failed probe. No live model provider was invoked; only deterministic dispatcher tools were used. [[lat.md/validity-evidence#Baselines]]
- **Effect:** the manual-path findings are probe-backed, while auto-settlement, expiry and NAV conclusions remain source-verified because a 365-day ecosystem run was not part of the probe; filesystem flakiness means a future rerun may differ, so both artifacts and source are cited.
- **Fix:** none required; keep recording probe outcomes verbatim rather than assuming the brief's EIO condition.

## F-13 — Low — baseline prose drift

- **Evidence:** [[lat.md/validity-evidence#Baselines]] states the shipped script "is profitable on one of the three seeds", while `docs/reference/scripted-year-baseline.json` marks seeds 1/2/3 all `profitable:true` (profitCents `240167`/`1400425`/`1761889`).
- **Effect:** an agent reading the doc may draw the wrong conclusion about the reference year; this is outside the credit lens but relevant to the settlement-evidence framing of stage 8.
- **Fix:** update the doc sentence to match the committed artifact, or have the artifact regenerate this prose, and keep the artifact authoritative.

## Recommended fix order

1. **F-01, F-03** — supply ecosystem programs for all rulesets and make term end reachable in-season; without these the auto path can neither fire nor be observed.
2. **F-02, F-08** — add a scored credit bucket and stop the read view double-counting settled value, so credit value is visible and unambiguous in NAV.
3. **F-06** — give expiry a real cash/write-off leg guarded by the settlement marker, completing the economic lifecycle.
4. **F-04, F-05** — wire buyer-standing consequences and observation/enabling hints so the agent can perceive and manage the strategy.
5. **F-09** — add the seeded two-path driver and committed artifact, then verify no double-payment and a positive credit NAV delta on seed 1.
6. **F-07, F-10** — tighten argument schemas and validation so callers cannot self-harm or be misled by unused price fields.
7. **F-13** — reconcile baseline prose with the committed artifact.
