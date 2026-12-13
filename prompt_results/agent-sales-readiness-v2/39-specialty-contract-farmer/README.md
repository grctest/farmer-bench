# 39 - Specialty-contract farmer audit (agent-sales-readiness-v2)

Audit of the specialty-programme sales tech tree (identity preservation,
documents, caller-mark rejection) for agentic readiness over a 365-day season.
Source-only audit: runtime behavior is **not re-probed** (see
`verification.md`).

Lens: programmes require filed documents and identity gates; caller marks must
be ignored.

## Stage documents

| Stage | Document | Headline result |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Programme terms are readable; observation exposes only delivery deadlines, not gate state. |
| 2 Terms | `02-terms.md` | `SPECIALTY_PROGRAMME_TERMS` is consumed by sign, gates, premium, unit, slots and shortfall helpers. |
| 3 Identity gates | `03-identity-gates.md` | Gates block a non-conforming lot, but audit and isolation evidence are weak or self-attested. |
| 4 Caller marks | `04-caller-marks.md` | `deriveIdentityRecord` rebuilds from state and caller price/grade/identity flags are echoed as ignored. |
| 5 Settlement | `05-settlement.md` | `identityPreservedSettlementCents` posts real cash; the malting branch reports a settlement figure that differs from the posted one. |
| 6 Tools | `06-tools.md` | `specialtyMarketToolEntries` is routed; `specialtyContractDeadlines` is dead (duplicated in `namedDeadlines`). |
| 7 Probe | `07-probe.md` | Source-traced expected rejections (missing documents, forged marks); not executed in this audit. |
| 8 Settlement and evidence | `08-settlement-and-evidence.md` | Cash and inventory mutate; document ids are checkboxes without evidence payloads; no runtime year replayed. |

## Findings and fixes

`findings-and-fixes.md` ranks every finding by severity with the exact
file/symbol fix. `verification.md` records method, constraints and caller
chains.
