# Stage 5: Payment, permanence and stacking

Verdict: **Partially functional** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `settle_ecosystem_credits` (order 125, phase `*`), `cancel_ecosystem_enrollment` (order 24.5, phase `M/A/E`), Night expiry auto-settlement, `get_ecosystem_markets` status | `advanced-systems.ts:2294-2396`, `:307-350`; `programs.ts:1712-1838`; `ecosystem-markets.ts:834-928` | source-verified |
| Reachable | Settle requires status `verified`, not settled, no CRP conflict, payment > 0; cancel requires an existing non-cancelled record; both resolve the catalog program | `advanced-systems.ts:2304-2354`; `programs.ts:1721-1749` | source-verified |
| Executed | Balanced `cash`/`other_income` posting under a field-year once-key; cancel posts `fines` debit with `cash` and/or `accounts_payable` legs and a standing hit | `advanced-systems.ts:2355-2393`; `programs.ts:1764-1817`; `ecosystem-markets.ts:868-897` | source-verified |
| Effective | Payment = `round(credits × 2,200)` in `habitat-acre-year` with no caller price; permanence breach within `record.permanenceYears` debits 2× paid; reversal debits the declared percentage; `programStackingAllowed` gates only FSA/CRP/disaster ids | `ecosystem-markets.ts:931-939`, `:954-993`; `programs.ts:108-115` | source-verified |
| Observable and recoverable | `ALREADY_SETTLED`, `NOTHING_TO_SETTLE`, `NOT_VERIFIED`, `PROGRAM_CONFLICT`; settlement notice `NOTICE-ECOSYSTEM-SETTLED-<id>`; `get_ecosystem_markets` shows nav and pending clawback | `advanced-systems.ts:2311-2354`; `ecosystem-markets.ts:446-451`, `:886-896`; `advanced-systems.ts:327-345` | source-verified |
| Settled and durable | Once-key `ecosystem:<fieldId>:<yearIndex>` blocks a second payment in the same field-year; typed `settledYearIndex/settledDay` plus note mirror; invariants validate settled dates | `ecosystem-markets.ts:400-408`, `:434-444`, `:457-472`; `invariants-advanced-systems.ts:1082-1089` | source-verified |
| Repeatable and economical | Second settle `ALREADY_SETTLED`; Night pass re-checks the once-key. **Partial:** overlap keyed to start year, certification double-use, fee double-counted in NAV; economics not established (no run) | `programs.ts:1575-1622`; `certifications.ts:399-433`; `scoring.ts:279-300`; operator constraint | source-verified — F-07, F-06, F-08; not re-probed |

## Complete trace

- **Public tool / action:** `settle_ecosystem_credits` → `ecosystemSettlementCents` / `ecosystemSettlementOnceKey` / `ecosystemSettlementMarker`; `cancel_ecosystem_enrollment` → `ecosystemYearsHeld` → `cancelEcosystemEnrollmentRecord` → `ecosystemPermanenceClawback`; Night `expireEcosystemRecordsForState` via `sweepComplianceFilings`.
- **Exact schema:** settle/cancel are generated migration schemas over handler keys (`recordId`, and `reversalPct` for cancel — `input-schema-fallbacks.json` lists `cancel_ecosystem_enrollment: ['action','recordId','reversalPct','reversal_pct']`). No price/capacity argument is admitted on either path.
- **Registration / availability:** single entries at `advanced-systems.ts:3099` and `programs.ts:1712-1838`; `TOOL_BY_NAME` duplicate guard (`registry.ts:908-917`); `isAgentAdmitted`/`providerVisibleTools`; `availableToolsForState` phase filter (settle `*` in all windows, cancel `M/A/E`).
- **Handler → engine mutation:** `ecosystemCreditPaymentCents(program, credits)` derives cents from the catalog price (`:931-939`); `ecosystemPermanenceClawback` returns `paid*2`/`cancelled`/`permanence_breach` or `round(paid*reversalPct/100)` (`:954-993`); `ecosystemYearsHeld` is the shared day-adjusted year count (`:998-1005`).
- **Scheduler / Night caller:** `sweepComplianceFilings` calls `expireEcosystemRecordsForState` every night (`compliance.ts:316-324`); it settles only verified records that reached contract end and are not already settled (`:834-928`). Within a 365-day run a catalog 5-year (or even season 1-year, ending next crop year) contract does not reach expiry, so the explicit settle tool is the live in-season path.
- **Persisted state / invariants:** record status, credits, quote, settlement marker and notice; `assertEcosystemMarkets`/`assertEcosystemRecord` validate them (`invariants-advanced-systems.ts:1009-1094`).
- **Observation / alert:** `NOTICE-ECOSYSTEM-SETTLED-<id>`, expiry notices, contract-end deadline with `settle_ecosystem_credits` as enabling tool (`observe-alerts.ts:1026-1043`); the `sell_ecosystem_credits` opportunity appears when verified records exist (`profit-opportunities.ts:360-363`, `:646-647`, `:924-925`).
- **Ledger / NAV settlement:** settle debits `cash` / credits `other_income` under the once-key; NAV counts verified-unsettled credits net of registry fee (`:942-951`; `scoring.ts:279-300`, `:820-825`, `:908-909` alias not double-summed); clawback debits `fines` and moves standing.
- **Evidence class:** source-verified; no runtime probe.

## Findings

- **F-07 (High):** `certificationHabitatWorkRecorded` treats any active ecosystem record whose `practice` contains `habitat` as pollinator-certification evidence (`certifications.ts:399-433`), and `certificationPracticeReady` uses it to satisfy the pollinator gate (`:490-516`); the certification premium then pays separately through `resolveCertificationSale`. The same `eco-biodiversity` acre-year therefore backs both a biodiversity credit and a certification premium, with no exclusion of credited acres.
- **F-06 (Medium):** `ecosystemStackingConflict` / `ecosystemEnrollmentDuplicate` match only `startedYearIndex === yearIndex` (`ecosystem-markets.ts:324-351`), so a 5-year record begun in year 0 and a season record begun in year 1 on the same field can both be verified in year 1; the full enrollment tool also lacks duplicate/stacking guards (`advanced-systems.ts:2087-2105`). The field-year once-key prevents a second *cash* payment, but both records can be `verified` and counted in NAV before settlement.
- **F-08 (Medium):** `ecosystemNavCents` returns `payment - registryFee` (`:942-951`), and the scoring fallback does the same (`scoring.ts:285-299`). The 400¢/acre fee already reduced cash at enrollment, so the unsettled-credit NAV bucket subtracts it a second time; NAV jumps by exactly the fee when a verified credit is settled.

Resolved here (not open): same-acre-year double **payment** (field-year once-key in both settle paths), record-status gating, and caller-price substitution. `programStackingAllowed` (`programs.ts:108-115`) is confirmed to cover only `arc`/`plc`/`crp`/`eqip`, not ecosystem records — the ecosystem guard is `ecosystemStackingConflict`.

Fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
