# Stage 8 — Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Fixed-seed 365-day probe (`--seed 1`)

`run/probe-season.ts` runs a real seed-1 season from day 110 (documented
precondition: inside corn's planting window) to day 365 with the public tool
surface: it records all 31 lifecycle duties via `record_chain_audit`, injects
one seed-corn lot, plants F-001, and ticks the remaining 255 days through real
phase transitions.

Observed result:

```json
{"events":["audits-recorded","plant:OK"],
 "finalDay":365,
 "cashCents":1758323,
 "chainRecords":30,
 "chainSummary":{"complete":0,"missing":31,"waived":0,"total":31},
 "cornLots":[],
 "verification":{"checks":0,"chainDutiesComplete":0,"chainDutiesTotal":31,"auditReady":false},
 "cleanAuditCreditCents":0}
```

- The 365-day run completed (`finalDay: 365`).
- All 31 audit calls were recorded as `missing` (no state evidence), leaving
  `complete: 0`, `traceable: false`, `auditReady: false` and the clean-audit
  credit at 0. The 30 retained rows reflect the last-write/dedup retention of
  the same duty/day keys.
- The planted corn reached `plant:OK` but did not mature into a harvested lot
  by day 365 (the known seed-1 maturity calibration limit; see report 25), so
  no grain settlement was reached in this season.
- Final cash (1,758,323c) comes from normal season flows, not from the
  traceability chain.

## NAV equivalence

A direct seed-1 check records three chain-audit rows (including an evidenced
`plant` duty and two unevidenced duties) and re-computes NAV:

```json
{"before":22137700,"after":22137700,"delta":0,"records":3}
```

`chainAuditReport` is not a term in `computeNav` (`scoring.ts`); the only
verification-derived NAV-adjacent credit (`verification.traceabilityCreditCents`)
is 0 because `auditReady` is false.

## Cash/standing paths the mechanic was supposed to feed

| Path | Status |
|---|---|
| Clean-audit credit 5,000c (`verification.ts#cleanAuditCreditCents` → `recordVerificationOutcome` ledger post) | **Unreachable** — requires `chainAuditReport.traceable`, which is permanently false ([03-completeness.md](03-completeness.md)) |
| Honey neighbour/co-op/donation gate (`community.ts#neighbourSaleBlock`) | **Unreachable** — same `traceable` gate |
| Lot-level residue risk (`traceabilityComplete` → 20% foreign-matter risk, 30,000c fine) | **Live** — the only real cash transmission of lineage, limited to residue-tested products ([05-residue-coupling.md](05-residue-coupling.md)) |
| Buyer standing | No chain-audit reader moves standing; no standing delta exists for an audit record |
| Grain sale price | No traceability factor in `settledLotPriceCents` ([04-audit-report.md](04-audit-report.md)) |

## Verdict

**The lifecycle chain audit is cosmetic in a 365-day year.** It mutates a
persisted readout but lands no cash, receivables, NAV or buyer-standing effect;
the one credit route is blocked by an unreachable completeness gate. Lot
lineage itself does have a real (penalty-only) residue-risk effect for
residue-tested products. The sales lens is not reachable end-to-end.

See findings F1, F2 and F7 in [findings-and-fixes.md](findings-and-fixes.md).

