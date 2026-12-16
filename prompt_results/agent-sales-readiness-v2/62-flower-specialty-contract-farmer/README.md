# 62 - The flower-specialty-contract farmer

Audit of the recurring florist contract lens: delivery slots, identity and variety, shortfall and filed terms, with caller marks ignored.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention and "no runtime ledger delta measured" where a probe would appear.

## Verdict

Works: the recurring florist programme is a real entry in `SPECIALTY_PROGRAMME_TERMS` read through `specialtyProgrammeTerms`; identity and variety are rebuilt from persisted lot/field/seed-chain state (`deriveIdentityRecord`), the grade gate refuses cull bunches, missing filed documents refuse settlement, and a short delivery is priced from the committed quantity and deducted from cash. One Medium gap: the booked delivery slot is validated when signed/reserved but not checked at settlement, and `contractPricingType` has no caller in the specialty path.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Programme terms | [stage-2-programme-terms.md](stage-2-programme-terms.md) | works |
| 3 Identity and variety | [stage-3-identity-and-variety.md](stage-3-identity-and-variety.md) | works |
| 4 Delivery slots | [stage-4-delivery-slots.md](stage-4-delivery-slots.md) | works (not enforced at settlement) |
| 5 Shortfall | [stage-5-shortfall.md](stage-5-shortfall.md) | works |
| 6 Documents and gates | [stage-6-documents-and-gates.md](stage-6-documents-and-gates.md) | works |
| 7 Tools and caller marks | [stage-7-tools-and-caller-marks.md](stage-7-tools-and-caller-marks.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
