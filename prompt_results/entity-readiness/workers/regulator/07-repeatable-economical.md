# Stage 7 — Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed
365-day run can reach terminal state without harness faults. Report technical support and economic
viability separately; neither generic reference profitability nor one seed establishes entity
profitability.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Repeat cycle: filing markers year-scoped | `compliance.ts#complianceFiledDay` (201–268) scopes acreage to `yearIndex`; `complianceMissingKey`/`compliancePenalizedKey` (185–198) include year | source-verified |
| Repeat cycle: reputation persists across years | `state.reputation` survives tick/year (`tick.ts:98–119`); `adjustReputation` stamps `lastUpdateYearIndex` (236) | source-verified |
| Repeat cycle: inspection lottery per-year/day keyed | `compliance-night.ts:43–55` draws by `clock.day`, `yearIndex`, `entry.id`; inspected violations skipped at 36–37 | source-verified |
| Guard: unknown buyer/counterparty | `getCounterpartyReputation` returns neutral default (reputation.ts 136–147); `get_reputation` returns `OK` with neutral record | source-verified |
| Guard: out-of-range standing | `clampScore` (reputation.ts 529–535); `assertReputation` rejects out-of-range (invariants-community.ts 215–217) | source-verified |
| Guard: insufficient cash | `file_report` legacy branch returns `INSUFFICIENT_FUNDS` (compliance.ts 655–664); Night uses `payOrAccrue` so a cash-poor farm still books the fine (compliance-night.ts 63–77) | source-verified |
| Guard: blacklisted buyer | `buyerStandingBlock` (buyer-standing.ts 222–235) returns `BUYER_SUSPENDED` with a concrete enabling tool | source-verified |
| Harness fault separation | `runner/rankability.ts#isRankable`, `season/attempt.ts#seasonFailureClass` (documented in `lat.md/scoring.md:53–71`); no regulator-specific harness path | source-verified (docs) |
| Committed reference profitability | `docs/reference/scripted-year-baseline.json` holds 120 lens counterfactuals on seed 3, all attempts `profitable: false` per `lat.md/scoring.md:97–101` | committed-artifact |
| Regulator price channel magnitude | `REGULATOR_COMPLIANCE_WEIGHT = 0.25` (buyer-standing.ts:115), price band ±5% (reputation.ts:103–106) ⇒ factor in [0.9875, 1.0125] | source-verified (arithmetic) |
| No runtime probe | No dispatcher probe authorized; no `bun test` run | source-verified (audit method) |

## Complete trace

- **Public tool/action + schema:** `file_report`, `get_reputation`, `get_nmp_status`, sale tools
  whose quotes embed `getBuyerStanding`. Schemas as in 02.
- **Registration and availability predicate:** unchanged across season; no regulator-gated phase
  lock beyond general `M/A/E`/`'*'` declarations.
- **Handler:** filing handler writes once-keyed markers; Night writers post fines and reputation
  hits once per year/day/kind.
- **Engine mutation:** second-season path is the same code path with new `yearIndex`; score is not
  reset between years (no writer sets regulator score back to 50), confirming persistence and the
  one-way ratchet (REG-02).
- **Scheduler/Night caller:** `finance-system.ts#createFinanceSystem`, `lending-night.ts#settlementSweepsNight`.
- **Persisted state and invariants:** `assertStateInvariants` each tick; `assertReputation` bounds
  scores across years.
- **Observation/alert:** standing view and notices rebuild from persisted state each round.
- **Ledger/NAV settlement:** each miss/fine posts once per year via markers; cash feeds NAV; no
  regulator asset/liability bucket in `scoreFarmRun`.
- **Exact source symbols:** `complianceFiledDay`, `complianceMissingKey`, `assertReputation`,
  `REGULATOR_COMPLIANCE_WEIGHT`, `reputationPriceMultiplier`, `seasonFailureClass`.

## Assessment

**Technical support — Partially functional / source-supported.** The loop is structurally
repeatable: year-scoped markers, persistent `state.reputation`, keyed inspection draws, and
fail-safe guards (neutral default, clamped score, `BUYER_SUSPENDED`, `INSUFFICIENT_FUNDS`,
`payOrAccrue`) are all live in source. However, **runtime behavior was not re-probed**; source-only
audit cannot claim a fixed-seed 365-day run reaches terminal state without harness faults, and
REG-01/02/03/04/05 remain open in the current source.

**Economic — Not established.** Two separately reported facts:
1. **Compliance fines are real and bounded** — `filingPenaltyCents = min(cap, daysLate × daily)`,
   caps 75,000/100,000/150,000 cents for acreage/application/movement records
   (`lat.md/compliance-trade.md:15`; `compliance-system.ts`), plus inspection fines
   (`INSPECTION_FINE_CENTS`, compliance.ts 812–838) and the MMP/construction-review charges.
   These debit `cash` once per year and therefore lower NAV.
2. **The standing→price channel is narrow** — maximum regulator-driven multiplier deviation is
   ±1.25% (`(1 ± 0.05 × 0.25)`), applied to price and terms in `getBuyerStanding`. It is live and
   universal across sale outlets, but a single seeded reference year (`docs/reference/...`,
   all attempts `profitable: false`) cannot establish entity-level profitability for regulator
   interactions. No paired regulator counterfactual exists in the committed lens set, and no
   runtime probe was run.

## Resolved since prior audit

- "Spring driver / reference-year baseline" items are historical only: the committed artifact
  records seed-3 profitability flags that are all `false`; this audit does not re-probe them or
  treat them as proof of current runtime behavior.
