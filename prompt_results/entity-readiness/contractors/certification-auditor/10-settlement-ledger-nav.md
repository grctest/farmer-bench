# Stage 10 - Settlement, ledger and NAV

Audit context: seed `farmbench-audit-certification-auditor-02`; ruleset
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No runtime
probe (not re-probed).

## Gate

Per-acre costs and certified premiums post once through `postLedgerEntry`,
cash and NAV reflect them at the same tick, and `scoreFarmRun` counts the
certification status and associated assets/liabilities. Persistence must survive
`runTick` and the year boundary.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Fee posts once | `src/farmbench/tools/registry/certification.ts:198-214` one balanced `marketing`/`cash` posting; `ALREADY_ENROLLED` prevents a second; reinstatement posts its own fee once (`registry/compliance.ts:1129-1145`) | source-verified |
| Premium posts once | The premium is folded into the sale price and paid through the one sale posting (e.g. `markets-tool-sell-spot.ts:691-697` then `sellSpotLot`), not a second ledger entry | source-verified |
| Fine posts once | `settleCertificationFraudFines` posts one balanced entry per caught batch and marks the violations inspected (`certifications.ts:666-730`) | source-verified |
| Cash mirror updated | Every handler sets `finance.cashCents` from `accountBalanceCents(ledger, 'cash')` (`registry/certification.ts:224-228`; `certifications.ts:714-720`) | source-verified |
| NAV counts certification | `src/farmbench/engine/scoring.ts:861-870` adds `+feeCents` for certified and `-feeCents` for suspended applications into `certificationNavCents`; `:943-946` applies the bucket haircut; `:969` includes it in total | source-verified |
| Score includes it | `scoreFarmRun` (:1291-1367) scores both bases from `computeNav`, which includes `certificationNavCents`; `navAssetTotalCents` adds it (:1400) | source-verified |
| Results schema carries it | `src/farmbench/runner/results.ts:114` `certificationNavCents: Type.Optional(MoneySchema)` | source-verified |
| NAV semantics are a proxy | The fee is expensed at payment, then added back as an asset while certified; suspension books `-fee` on top, a 2 x fee swing with no cash flow (`scoring.ts:86-95` documents it as "certified-application value minus pending reinstatement liability") | source-verified (CERT-07) |
| Forced basis | `FORCED_LIQUIDATION_HAIRCUTS.certification = 0` (`scoring.ts:1074-1075`), so positive value is written off but negative suspension value is kept (`:943-946`) | source-verified |
| Persistence across tick/year | Applications live in FarmState and are carried by every tick; `certificationOrdinal` uses `yearIndex * 365 + day` (`certifications.ts:62-64`), continuous across the year boundary | source-verified |
| Same-tick reflection | Tool handlers return the mutated state; `cashCents` and NAV are recomputed from it before the envelope is built | source-verified |

## Full trace

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool/action | `apply_certification`, sale tools, `reinstate_certification` | source-verified |
| Exact schema | No amount/price override for the fee or premium | source-verified |
| Registration / availability predicate | `M/A/E`; no predicates | source-verified |
| Handler | `certification.ts`, sale handlers, `compliance.ts` | source-verified |
| Engine mutation | `postLedgerEntry`, `settleCertificationFraudFines`, `computeNav`, `scoreFarmRun` | source-verified |
| Scheduler/Night caller | `settlementSweepsNight` posts the fraud fine during Night; no separate certification accrual | source-verified |
| Persisted state and invariants | `ledger`, `finance.cashCents`, `extendedSystems.certifications`; `assertLedgerBalanced` via state invariants, `assertCertifications` | source-verified |
| Observation / alert | `navCents` on the envelope; `certificationNavCents` in the breakdown; premium withheld notice | source-verified |
| Ledger / NAV settlement | Fee: marketing debit/cash credit; fine: fines debit/cash+AP credit; premium: inside sale revenue | source-verified |
| Exact source symbols | `scoring.ts#computeNav`, `#scoreFarmRun`; `ledger.ts#postLedgerEntry`; `certifications.ts#settleCertificationFraudFines` | source-verified |
| Evidence class | source-verified | - |

## Assessment

**Pass with a documented NAV caveat.** The fee, the premium and the fraud fine
each post once and the cash mirror follows the ledger in the same tick; NAV and
the score read the certification bucket in both bases and the year-boundary
ordinal math is continuous. The caveat is the NAV proxy: the already-expensed
fee is added back as an asset while certified and booked as a liability while
suspended, so a suspension moves NAV by twice the fee with no cash flow, and
the positive side is fully written off in the forced basis. It is deliberate and
tested (`tests/unit/entity-readiness/contractors-certification-auditor.test.ts`
CA-10) but undocumented in `lat.md/scoring.md` (CERT-07).
