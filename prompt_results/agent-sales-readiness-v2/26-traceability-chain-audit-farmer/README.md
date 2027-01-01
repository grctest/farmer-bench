# The traceability-chain-audit farmer — sales-readiness audit

Audit of `prompts/sales-prompts/26-traceability-chain-audit-farmer.md` against the
current tree, re-derived 2026-12-29 with source verification and fixed-seed
(`--seed 1`) dispatcher probes.

## Verdict

**Fully live (implemented 2026-12-30).** The lifecycle chain audit and lot
lineage now work end-to-end through the public tool surface:

- `chainAuditReport.traceable` is reachable through real play: every one of the
  31 lifecycle duties is backed by persisted state, and an unsupported `complete`
  claim is still downgraded to `missing`.
- Real honey harvests write `origin.apiaryId`, so honey lots are traceable and
  the honey neighbour/co-op/donation gate reads lot lineage rather than the
  farm-level audit flag.
- Lineage has a real price consequence on grain too: untraceable lots take a 2%
  lineage dock in `settledLotPriceCents` (traced 460 c/bu vs untraced 451 c/bu
  under seed 1).
- `TRACEABILITY_INCOMPLETE` refusals name the real producing tool.
- Observation now publishes the full `chainAuditReport` summary and all
  saleable lots; `record_chain_audit` returns the stored status; the engine call
  sites use valid evidence tools; `get_apiary_quality` publishes chain-audit
  state and honey lot lineage.

See the implementation status appended to
[findings-and-fixes.md](findings-and-fixes.md) and the refreshed
[verification.md](verification.md). The original audit evidence below is kept
intact as the baseline.

## Original audit verdict (2026-12-29)

**Historical finding (2026-12-29, since fixed):** lot lineage
(`traceabilityComplete`) really gates residue-tested sales and really prices
untraceable foreign-matter risk, but the lifecycle **chain audit**
(`chainAuditReport` / `recordChainAudit`) is effectively cosmetic: its
`traceable` summary can never become `true` through real play, and the two
cash/buyer gates that read it (honey neighbour/co-op sales and the clean-audit
credit) are therefore permanently closed.

- **What works.**
  - `record_chain_audit` and `get_chain_audit` are exposed in all phases and
    mutate/read a durable `state.chainAudit.records` ledger; unknown duty or
    wrong `evidenceTool` returns `VALIDATION_ERROR`.
  - The engine refuses to fabricate audit evidence: a `status: complete` call
    with no completed work order is stored as `missing` (probe `AUDIT_NO_EVIDENCE`).
  - Lot lineage is observable before sale: `buildObservation`'s
    `sales.saleableLots[].traceable` / `provenanceLotId`,
    `get_lot_provenance`, and `get_food_safety_status` all read
    `traceabilityComplete` from persisted lot state.
  - Lot lineage changes acceptance and cash for residue-tested products:
    untraced eggs `sell_product` → `TRACEABILITY_INCOMPLETE` (0c); traced eggs
    → `OK` (+275c). A seed-1 untraced lot (`L-SCAN-7`) fails the lab screen
    with `FOREIGN_MATTER` (20% risk, −31,500c) while the identical traced lot
    passes (−1,500c fee only).
  - Caller-supplied sale prices are rejected on the spot surface
    (`CALLER_PRICING_IGNORED`).
- **Broken / missing.**
  1. **BLOCKER — `chainAuditReport.traceable` is unreachable.**
     `dutyEvidenceFor` only accepts a completed work order whose `operation`
     equals the duty id or one of the duty's tool names, plus one value-added
     production special case. Only 6 of the 31 published duties can ever match
     (`plant`, `fertilize`, `spray`, `harvest`, `dry-store`, `value-added/cleanout`);
     the other 25 (including `soil-test`, `sell`, all `dairy-day`, most
     `livestock-herd`, and 5 of 6 `value-added`) have no evidence producer.
     Recording all 31 via the public tool returns `complete: 0, missing: 31,
     traceable: false`. ([03-completeness.md](03-completeness.md), F1)
  2. **BLOCKER — honey is unsellable on every outlet.** Real honey harvest
     writes a lot with no `origin`/lineage field, so `traceabilityComplete` is
     `false`; `sellLivestockProduct` refuses it with `TRACEABILITY_INCOMPLETE`
     and points at `manage_livestock action:inspect`, which cannot add lineage.
     `neighbourSaleBlock`'s honey gate instead reads the unreachable farm-level
     `chainAuditReport.traceable`. ([07-remediation.md](07-remediation.md),
     [06-rejection-and-risk.md](06-rejection-and-risk.md), F2)
  3. **HIGH — `buildObservation` hides the audit/lineage it claims to expose.**
     `SALES_SLICE_CHAR_BUDGET` (900 chars) trims `saleableLots` to one row and
     prunes `sales.credentials` entirely, so `credentials.chain` is absent in
     the default observation even after an audit row exists.
     ([01-orientation.md](01-orientation.md), F3)
  4. **HIGH — the observation chain summary disagrees with the audit report.**
     `sales.credentials.chain` counts only recorded rows, so after one recorded
     duty it reports `complete:1, missing:0` while `chainAuditReport` reports
     `complete:1, missing:30, total:31`. ([01-orientation.md](01-orientation.md), F4)
  5. **MEDIUM — `record_chain_audit` echoes the caller's status.**
     When the engine downgrades a claimed `complete` to `missing`, the response
     still returns top-level `status: "complete"` (only `record.status` says
     `missing`). ([02-record-creation.md](02-record-creation.md), F5)
  6. **MEDIUM — several engine `recordChainAudit` call sites are silent no-ops.**
     `livestock-herd/records` is called with `evidenceTool: 'manage_livestock'`
     and `livestock-herd/breed` with `'give_colostrum'`; neither is in the
     duty's `toolNames`, so `recordChainAudit` returns the state unchanged.
     The honey harvest call (`apiary-season/harvest-sell`) is accepted but
     stored as `missing` because no matching work order exists.
     ([02-record-creation.md](02-record-creation.md), F6)
  7. **MEDIUM — lineage never reaches price for grain.** `sell_spot` only
     requires traceability when `residueTestRequired(productId)` is true, and
     `settledLotPriceCents` has no traceability term: traced and untraced corn
     both settled at 460c/bu with identical cash (+45,885c).
     ([04-audit-report.md](04-audit-report.md), [06-rejection-and-risk.md](06-rejection-and-risk.md), F7)
  8. **LOW — `get_apiary_quality` describes chain-of-custody state it does not
     publish.** The tool description claims chain-of-custody audit state but the
     engine `apiaryQuality` return has no `chainAudit` field.
     ([01-orientation.md](01-orientation.md), F8)

## Evidence summary

| Check | Result |
|---|---|
| `get_chain_audit` / `record_chain_audit` exposed | Yes (all phases) |
| `record_chain_audit` durable mutation | Yes (`state.chainAudit.records`) |
| Fabricated complete downgraded to missing | Yes (`AUDIT_NO_EVIDENCE`) |
| Probe duty evidence (`plant` + completed WO) stores complete | Yes |
| `chainAuditReport.traceable` reachable through play | **No** — 31 duties, 25 with no evidence producer |
| Record all 31 duties via public tool | 0 complete, 31 missing, credit 0 |
| `buildObservation` exposes `credentials.chain` | **No** — pruned by 900-char budget |
| `saleableLots[].traceable` exposed | Yes, but trimmed to one lot |
| Observation chain summary matches report | **No** (1/0 vs 1/30) |
| Lot lineage gates residue-tested sale | Yes (eggs: `TRACEABILITY_INCOMPLETE` vs `OK`) |
| Lineage changes residue test outcome (seed 1) | Yes (`L-SCAN-7`: `FOREIGN_MATTER` vs `OK`, −31,500c vs −1,500c) |
| Lineage changes grain sale price | **No** (460c both) |
| Honey sale after real harvest | **Blocked** (`TRACEABILITY_INCOMPLETE`, 0c) |
| Caller price rejected | Yes (`CALLER_PRICING_IGNORED`) |
| Clean-audit credit reachable | **No** (`auditReady: false`, credit 0) |
| Fixed-seed 365-day season | See [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |

## Report contents

- [01-orientation.md](01-orientation.md) — what `buildObservation` shows before a sale
- [02-record-creation.md](02-record-creation.md) — `record_chain_audit` exposure and mutation
- [03-completeness.md](03-completeness.md) — `traceabilityComplete` and the farm-level gate
- [04-audit-report.md](04-audit-report.md) — `chainAuditReport` and its live readers
- [05-residue-coupling.md](05-residue-coupling.md) — lineage → `residueTestOutcome`
- [06-rejection-and-risk.md](06-rejection-and-risk.md) — traced vs untraced lots under seed 1
- [07-remediation.md](07-remediation.md) — can custody gaps be repaired before sale?
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — the 365-day season
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes
- [verification.md](verification.md) — anchors, probes and commands

Probe scripts and raw output: [`run/probe-chain-audit-loop.ts`](run/probe-chain-audit-loop.ts),
[`run/probe-sale-and-residue.ts`](run/probe-sale-and-residue.ts),
[`run/probe-season.ts`](run/probe-season.ts), and their `.output.txt` companions.
The prior `probes/` folder (if any) was left untouched.

## Method and evidence classes

- `source-verified`: every file/symbol cited was read in the current tree and its
  live caller chain traced.
- `runtime-probed`: seed-1 fixed-seed dispatcher probes (`invokeTool`) on
  unchanged engine code. Documented preconditions (synthetic lot injection,
  clock placement) are recorded in the probe headers.

