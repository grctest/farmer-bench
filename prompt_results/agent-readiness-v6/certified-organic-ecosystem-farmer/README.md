# Agent-readiness v6 audit - the certified-organic + ecosystem-services farmer

**Scenario:** `prompts/scenario-prompts/09-certified-organic-ecosystem-farmer.md`
**Audited:** 2026-12-17, source-only (no tests, no dispatcher probe, no live provider).
**Evidence classes used:** `source-verified` (current source read in this audit), `committed-artifact` (checked-in reference artifacts), `historical` (only where a lat.md note records a prior state). No `runtime-probed` claim is made anywhere in this report.

## Overall verdict: Partially functional

The certification / records / ecosystem-credit / program loop is registered once per public name and wired into a real Night chain, and every settlement posts through the balanced ledger with once-keys. But the loop is not ready end-to-end for this persona:

- the certified premium is prorated by `acres / saleUnits`, comparing acres with bushels, so a normal grain sale pays ~0.01-0.05% instead of 9%, while splitting the same sale into small chunks pays the full premium every time (no cumulative cap);
- ecosystem practice evidence is satisfied by free-text, unbound agent log entries, so credits can be earned without doing the practice;
- `settle_ecosystem_credits` and `cancel_ecosystem_enrollment` need `recordId`, which the provider-visible schema never declares;
- the annual ecosystem enrollment path lacks the duplicate/stacking guards the season path has;
- the audit probability is drawn per day, not per year, and the sale path re-rolls it on every sale day without the yearly marker the Night path uses;
- economically, the committed reference baseline is unprofitable on all three seeds, the committed certification scenario reports exactly the same NAV as uncertified sale scenarios, and the transitional premium is negligible at realistic volumes unless sales are chunked.

## Results, separated

### Technical support: Partially functional

| Stage | Verdict |
|---|---|
| 1. Orientation | Partially functional |
| 2. Certification | Partially functional |
| 3. Records / logbook | Partially functional |
| 4. Certified sale | Partially functional |
| 5. Ecosystem credits | Partially functional |
| 6. Programs and filings | Partially functional |
| 7. Profit / durability | Not verifiable (source-only) - technical loop reconciles, economics not viable on evidence |

Positive technical facts (source-verified):
- exactly one registry entry for `apply_certification`, `log_certification_record`, `get_certifications`, `file_log_entry`, `get_records_status`, `get_verification_status`, `sell_spot`, `sell_direct`, `settle_elevator`, `enroll_ecosystem_market`, `enroll_ecosystem_market_season`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, `cancel_ecosystem_enrollment`, `get_ecosystem_markets`, `apply_grant`, `file_acreage_report`, `close_program_documents`, `enroll_crp`;
- `auditCertificationsNight` is called from `settlementSweepsNight` (`finance/lending-night.ts:132-144`) whenever persisted applications exist;
- `recordCompletedWorkOrder` is called by `engine/scheduler/index.ts:2540`, and the old `executeCommand` auto-log path is documented `@intentional-unwired`;
- `postFsaArcPlc`, `sweepComplianceFilings`, `auditComplianceFilings`, `expireEcosystemRecordsForState`, `grantReceiptsNight` and `crpRentalNight` all have live Night callers in `finance-system.ts`;
- ecosystem settlement is protected by a field-year ledger once-key on every payment path, and NAV carries verified unsettled credits with a 0.5 forced-liquidation haircut;
- CRP and ecosystem claims conflict through `crpConservationConflict`, and ARC/PLC and CRP conflict through `programStackingConflict`.

### Economic result: Not viable on current evidence

- Committed reference baseline (`docs/reference/scripted-year-baseline.json`, seeds 1/2/3): terminal NAV 12,064,668 / 7,602,436 / 18,512,657 cents against a 35,110,638-cent opening - all unprofitable, with `harvestedCropLots: 0`. This is a generic reference result, not persona profitability, but it is the only committed 365-day anchor and it is strongly negative.
- The committed `certification_welfare_sale` mechanic scenario (apply transitional certification on 10 acres, sell 100 bu) reports profit `8,148` cents and terminal NAV `35,168,686` - exactly the same numbers as the uncertified `pulse_grain_sale` scenario. The artifact therefore shows no certification premium and no visible fee effect; it cannot support a claim that certification pays.
- Arithmetic: with 40 enrolled acres and an 8,000-bu corn crop, a single sale pays `9% × min(1, 40/8000) = 0.045%`; 200 sales of 40 bu each would pay 9% on every bushel with no annual cap.
- Program income that is reachable in-run is small relative to the baseline drawdown: CRP needs a ~6.3M-cent program-eligible parcel purchase and pays ~936k cents/year only if enrolled before the day-200/275 sweep; a water-quality ecosystem record pays ~10,800 cents/acre-year (432k cents on 40 acres) from a registry fee of 250 cents/acre; FSA ARC/PLC pays only when the market price falls below the 442/1,071/635-cent references and only after the day-30 election, day-137 report and document closure.
- One fixed seed cannot establish persona profitability, and the multi-year organic premium is unreachable inside a 365-day run by construction (`3 × 365 = 1,095 > 364` days remaining on day 1).

## Persona configuration recorded for this audit

- seed `'1'` (repository fallback seed; `FARMBENCH_SEED_MODE` defaults to `fixed`);
- ruleset `realism_v1` (the sole ruleset);
- opening scenario `standard` (canonical opening: one 40-acre leased field `F-001`, base acres corn 20 / soybean 16 / winter wheat 4, cash 10,000,000 cents, operating line 5,000,000 cents);
- horizon 365 days / 1,460 ticks, one crop year;
- difficulty `standard`, observability `full`, perturbation `baseline`, stance `pragmatist`.

The seed was **not** dispatched. All findings below are source-derived; the arithmetic claims are labelled `source-verified` and the artifact claims `committed-artifact`.

## Files in this folder

| File | Contents |
|---|---|
| `stage-1-orientation.md` | Discovery/read tools, what they disclose and what they hide |
| `stage-2-certification.md` | `apply_certification`, transition arithmetic, audits, suspension, premium |
| `stage-3-records.md` | Logbook, auto-recording, coverage, verification evidence |
| `stage-4-certified-sale.md` | All crop sale outlets and the premium gate |
| `stage-5-ecosystem-credits.md` | Enroll/verify/settle/cancel, evidence, NAV, clawback |
| `stage-6-programs-and-filings.md` | FSA, CRP, grants, disaster aids, document closure |
| `stage-7-profit.md` | Fixed-seed reconciliation and repeatability |
| `findings-and-fixes.md` | All findings ranked, with exact fixes and regression scenarios |
| `verification.md` | How to re-check every claim in this report |

No prior v6 report for this scenario was available in `/tmp/opencode/agent-readiness-v6-archive/` (the archive holds only `chicken-farmer`), so nothing was carried over; all statuses were formed from current source first.
