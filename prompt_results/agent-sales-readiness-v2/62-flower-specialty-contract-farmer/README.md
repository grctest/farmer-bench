# 62 - Flower specialty contract farmer audit

Recurring florist contract lens over FarmBench: sign the programme, file the documents,
book a morning/afternoon slot, keep variety identity through grading, deliver, settle the
premium against shortfall, and reject forged caller marks. Source-only audit of the
current working tree; no dispatcher probe was run (batch rules forbid it), so every
finding is a file/symbol pair with its live-caller chain.

- Fixed seed for the intended probe: `--seed 1` (not executed).
- Intended probe command: `bun run farmbench smoke --seed 1` followed by the scripted
  tool sequence `get_specialty_terms -> sign_specialty_contract -> file_specialty_document
  -> sample_lot -> settle_specialty_contract` through the public registry.
- Observed ledger delta: **not re-probed** (source-only audit). No runtime cash,
  receivable, NAV or buyer-standing numbers are claimed anywhere in this folder.

## Verdict

**Fail - not agent-ready.** The florist programme, tools, identity derivation, grade
gate, document gate and cash posting are all wired, but four high-severity defects let a
premium be paid without a contract, ignore the booked slot and due day, leak the
delivery booking, and never charge a completely missed delivery. Severity counts:
High 4 / Medium 4 / Low 3.

## Index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | advisory-only (deadline visible, contract status not) |
| 2 Programme terms | [stage-2-programme-terms.md](stage-2-programme-terms.md) | works |
| 3 Identity and variety | [stage-3-identity-variety.md](stage-3-identity-variety.md) | advisory-only (gate exists, variety not locked) |
| 4 Delivery slots | [stage-4-delivery-slots.md](stage-4-delivery-slots.md) | dead/missing (slot and due day inert) |
| 5 Shortfall | [stage-5-shortfall.md](stage-5-shortfall.md) | mint defect (only at settlement, optional, capped) |
| 6 Documents and gates | [stage-6-documents-gates.md](stage-6-documents-gates.md) | advisory-only (checkbox documents, bypassable) |
| 7 Tools and caller marks | [stage-7-tools-caller-marks.md](stage-7-tools-caller-marks.md) | works |
| 8 Settlement and evidence | [stage-8-settlement.md](stage-8-settlement.md) | mint defect (premium without contract) |

Also: [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
