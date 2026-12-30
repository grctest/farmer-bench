# Prompt: The specialty contract farmer

Runtime + source audit of `prompts/sales-prompts/39-specialty-contract-farmer.md`, executed on 2026-12-29 against the current tree with fixed seed `--seed 1`.

## Overall verdict

**Partially working — the document and identity gates are live and the programme premium posts to cash, but the specialty loop is not fully agent-safe: the delivery window ignores its delivery year, the gate-failure hint names the wrong enabling tool, isolation evidence is caller-asserted, and there is no read-side contract/gate status.**

- **Works:** `SPECIALTY_PROGRAMME_TERMS` is the live terms authority consumed by sign, file, sample and settle; `specialtyIdentityGates` and `cleanoutComplete` block a non-conforming lot with `IDENTITY_GATES_FAILED`; `deriveIdentityRecord` rebuilds identity from seed chain, hygiene cleanout, bin prep and seed purity; `identityPreservedSettlementCents` has a live caller and posts the premium to cash (probe: 46,000c commodity + 5,000c IP premium = 51,000c cash delta); missing documents are rejected with `MISSING_DOCUMENT` naming `file_specialty_document`; caller price/grade/spec marks are ignored or rejected; all six specialty tools are registered and routed.
- **Broken / misleading:** the delivery-window gate compares only day-of-year, so a contract signed after day 240 (`deliveryYearIndex = yearIndex + 1`) can settle immediately in the current year (probe confirms); `IDENTITY_GATES_FAILED` always names `sample_lot`, which cannot fix any gate; `record_isolation` accepts an arbitrary caller distance and even returns `OK` for an unknown field; observation `identityPreserved` reads the wrong field and is empty after `sample_lot`; no read tool exists for signed-contract documents or gate state; settlement echoes `programmeTerms` from the caller `contractKind` rather than the bound contract; the documented failed-lot price branch is dead in the live settlement path; `discountCents` is clamped but discarded on the IP branch; crop scope for non-flower programmes is never enforced.
- **Blocker:** a full fixed-seed 365-day dispatcher season was not completed. Measured engine cost was ~1.72 s/tick (8 ticks = 13.75 s), so 1,460 ticks is ~42 minutes. The specialty loop was exercised at day 1/100/250 on fixed-seed staged states instead, and the shortfall is disclosed in [08-settlement-and-evidence.md](08-settlement-and-evidence.md).

## Evidence classes

- `source-verified` — file/symbol existence and live-caller chain traced in the current tree.
- `runtime-probed` — fixed-seed `--seed 1` dispatcher probes recorded in [verification.md](verification.md) and [07-probe.md](07-probe.md).

## Report contents

- [01-orientation.md](01-orientation.md) — observation and compliance reads
- [02-terms.md](02-terms.md) — programme terms authority
- [03-identity-gates.md](03-identity-gates.md) — identity and cleanout gates
- [04-caller-marks.md](04-caller-marks.md) — state-derived identity vs caller marks
- [05-settlement.md](05-settlement.md) — premium settlement to cash
- [06-tools.md](06-tools.md) — tool exposure and dispatcher routing
- [07-probe.md](07-probe.md) — seed-1 rejection probes
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — cash, NAV and season evidence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes
- [verification.md](verification.md) — symbols, callers and probe transcripts

## Key evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 7 checked, 0 missing |
| `identityPreservedSettlementCents` live caller | `markets-specialty.ts:1533` (live) |
| `specialtyIdentityGates` live callers | `sample_lot`, `settle_specialty_contract` (live) |
| Missing-document rejection | `MISSING_DOCUMENT` → `file_specialty_document` |
| Non-conforming lot rejection | `IDENTITY_GATES_FAILED` → `sample_lot` (misleading) |
| Cash premium | probe: 51,000c posted, 5,000c premium |
| Full 365-day season | not completed (tick-cost blocker) |

No tests, source files, catalogs, config or `lat.md/` documents were modified.
