# Stage 4 — Permanence and NAV

**Verdict: Partially functional.** `ecosystemPermanenceClawback` computes a 2× permanence-breach or reversal-% debit, and the cancel tool posts it as a real fine with a standing hit; `ecosystemCreditsNavCents` books verified-unsettled value once, net of the registry fee. The remaining gap is that nothing in the Night sweep invokes the clawback automatically — it is voluntary-agent-only (EC-03, Medium).

## Intent from the design docs (source-verified)

`lat.md/marketing-channels.md#Ecosystem markets`: "Permanence breach claws back twice the paid amount; a reversal claws back the declared percentage. `ecosystemNavCents` counts only verified records, net of the registry fee, and `ecosystemPendingClawbackCents` projects liability without mutating state." `lat.md/compliance-trade.md#Finance, certification and program authority` describes the resolved program-authority wave (FSA day-137, CRP Night rental, persisted default consequences) — none of it is an ecosystem-permanence caller.

## Evidence matrix

| Item | Public tool / action + exact schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state + invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Clawback calc | none (engine helper) | engine | `ecosystemPermanenceClawback({record,program,yearsHeld,reversalPct})` | none | — | 2× paid if `yearsHeld<permanenceYears`, else `round(paid×reversalPct/100)` | — | debit `fines` when invoked | `ecosystem-markets.ts#ecosystemPermanenceClawback` (L954-993) | source-verified |
| Years held | none (engine helper) | engine | `ecosystemYearsHeld(record,clock)` | none | — | day-adjusted whole years | — | — | `ecosystem-markets.ts#ecosystemYearsHeld` (L998-1005) | source-verified |
| Cancel tool | `cancel_ecosystem_enrollment` — `recordId`, `reversalPct` | programs order 24.5, phase `M/A/E` | `cancelEcosystemEnrollmentRecord` → clawback | status `cancelled`, `creditsIssued:0`; posts fine | none | record; invariant | result `clawbackCents`, `reason`, standing before/after | `fines` debit; `cash`/`accounts_payable` credit; standing hit | `programs.ts#cancel_ecosystem_enrollment` (L1712-1838), `ecosystem-markets.ts#cancelEcosystemEnrollmentRecord` (L769-788) | source-verified |
| Pending liability | read-only | `get_ecosystem_markets` read | `ecosystemPendingClawbackCents` | none | — | projects, never mutates | `pendingClawbackCents`, `totalPendingClawbackCents` | no post | `ecosystem-markets.ts#ecosystemPendingClawbackCents` (L1008-1019), `advanced-systems.ts:327-345` | source-verified |
| NAV carry | scoring | `ecosystemCreditsNavCents` / pricers | `ecosystemNavCents` per record | read | — | verified, unsettled, ledger once-key absent; `payment − registryFee` | `get_nav_breakdown` | holding bucket; 0.5 forced-liquidation haircut | `ecosystem-markets.ts#ecosystemCreditsNavCents` (L747-766), `#ecosystemNavCents` (L942-951), `scoring.ts:87,141,208,283,909,991` | source-verified |

## Full trace (source-verified)

1. `ecosystemYearsHeld` computes a day-adjusted whole-year count shared by the cancel handler and the liability preview (`ecosystem-markets.ts:998-1005`), so a record one day short of its anniversary is not a full year.
2. `cancelEcosystemEnrollmentRecord` (L769-788) calls the clawback; when `status==='cancelled'` it clears `creditsIssued` and sets the record status. The cancel handler then posts a balanced ledger entry: debit `fines`, credit `cash` up to available cash and `accounts_payable` for any shortfall, and applies a bounded processor-standing hit of 1–25 (`programs.ts:1764-1817`). A caller-supplied `reversalPct` is clamped to [0,100] by `clampEcosystemPercentage`.
3. `ecosystemCreditsNavCents` (L747-766) sums `ecosystemNavCents(record, program)` only for verified, unsettled, not-ledger-settled records. `ecosystemNavCents` (L942-951) is `payment − registryFee`. Scoring declares the bucket (`scoring.ts:87,141,208`), computes it at L283 and L909, and publishes it as `ecosystemCreditsNavCents` at L991 with a 0.5 forced-liquidation haircut (L1071).

## Resolved items (do not re-report)

- **Program-authority wave** — certification enrolment confirmation / `certificationEvidenceCorroborated`, FSA day-137 check, CRP Night rental, persisted default consequences via `credit.ts#recordLoanDefaultConsequences`. Confirmed out of scope here; not re-reported.
- **Permanence/expiry callers were re-verified live** — the `expireEcosystemRecordsForState` Night caller is confirmed at `compliance.ts:321`, and the cancel path posts the clawback. What is *not* present is automatic enforcement of a breach the agent never cancels; see EC-03.

## Open finding

**EC-03 (Medium): no Night caller enforces the clawback.** Callers of `ecosystemPermanenceClawback` are exactly `cancelEcosystemEnrollmentRecord` (L778), `ecosystemPendingClawbackCents` (L1014) and the cancel tool (`programs.ts:1744`). Neither `compliance.ts` nor `financial-lifecycle.ts` calls it. `ecosystemPendingClawbackCents` is readout-only (`advanced-systems.ts:327-330`). Consequence: an agent that never calls `cancel_ecosystem_enrollment` keeps the paid cash and the NAV even if the underlying practice is reversed or abandoned; the projected liability is visible but never posted. Fix/regressions: `findings-and-fixes.md#EC-03`.

## Secondary NAV notes (Low, evidence class source-verified)

- The registry fee is subtracted in `ecosystemNavCents` even though the same fee already left cash at enrollment; this double-counts the cost. (Not promoted to a standalone finding to keep the report focused on the still-open item.)
- Production scoring always supplies `pricers.ecosystemCredits` (`scoring.ts:303-310`), so the catalog-priced fallback at L822 is effectively dead and the live fallback still tests the note marker (`(record.note ?? '') === 'credits settled'`, L288) rather than `ecosystemCreditsSettled`/once-key. Currently consistent because every settlement path writes the marker; latent drift only.

## Gate assessment

- **Exposed/Reachable/Executed:** pass for the voluntary cancel path.
- **Effective:** partial — clawback computes and posts correctly when invoked, but nothing invokes it automatically (EC-03).
- **Observable:** pass — `get_ecosystem_markets` publishes per-record and total pending clawback.
- **Settled/durable:** pass — NAV books the asset once and drops it after settlement; the clawback fine is balanced.

**Evidence class:** all rows source-verified; no runtime probe.
