# Stage 4 — Audit report

## Scope

Check `chainAuditReport`; is it more than a notice and does a sale tool read
it?

## The report

`src/farmbench/engine/chain-audit.ts#chainAuditReport` (line 45) builds one row
per published duty (31 rows) with `{status, evidenceTool, yearIndex, day,
note}`, plus a summary and the `traceable` boolean. It is a pure projection of
`state.chainAudit.records` against `LIFECYCLE_CHAINS`; it writes no state.

## Live readers (caller chain)

| Reader | File / symbol | What the report does there |
|---|---|---|
| Tool readout | `src/farmbench/tools/registry/foundation.ts:1271` (`get_chain_audit`) | Returns the full report |
| Duty readout | `src/farmbench/tools/registry/w3-read-tools.ts:621` (`get_lifecycle_duties`) | Merges per-duty status |
| Honey trade gate | `src/farmbench/engine/community.ts:385` (`neighbourSaleBlock`) | `traceable` blocks honey on co-op, neighbour and donation outlets |
| Verification/audit credit | `src/farmbench/engine/verification.ts:855` (`verificationFieldsFor`) | `auditReady` requires `report.traceable`; credit 5,000c |
| Runner conduct | `src/farmbench/runner/conduct.ts:352` | Summary only (non-agent reporting) |

There is **no caller in the ordinary crop/livestock sale price path**:
`market-sale-paths.ts#settledLotPriceCents` (line 645) has no traceability
input, and `sell_spot` / `sell_product` never read `chainAuditReport`.
`lat.md/compliance-trade.md` claims `chainAuditReport` scores what operators
recorded, which is true for the readout and the honey gate, but it has no
pricing influence.

## Is it more than a notice?

- It is a real persisted projection: `recordChainAudit` writes rows and
  `chainAuditReport` reads them; `get_chain_audit` returns them.
- Its only economic effect is the 5,000c clean-audit credit via
  `verificationFieldsFor` → `auditReady` → `cleanAuditCreditCents` →
  `recordVerificationOutcome`'s ledger posting
  (`verification.ts:780–810`).
- That credit is unreachable because `report.traceable` can never be true
  (see [03-completeness.md](03-completeness.md)).
- The honey alternative-outlet gate also reads `traceable` and is likewise
  unreachable.

## Fixed-seed evidence (`--seed 1`)

- `probe-chain-audit-loop.ts`: `get_chain_audit` starts at
  `complete:0, missing:31, traceable:false`. One evidenced `plant` duty moves it
  to `complete:1, missing:30, traceable:false`.
- `probe-sale-and-residue.ts`: after recording all 31 duties through the public
  tool, the report is still `complete:0, missing:31, traceable:false` and
  `cleanAuditCreditCents: 0`.
- `get_chain_audit` is exposed and read-only; it does not change acceptance or
  price for any ordinary sale.

## Verdict

**The report exists and has two intended economic readers, but one is
permanently false and the other has no pricing path.** For ordinary crop and
livestock sales the chain audit is advisory only.

See F1 and F7 in [findings-and-fixes.md](findings-and-fixes.md).

