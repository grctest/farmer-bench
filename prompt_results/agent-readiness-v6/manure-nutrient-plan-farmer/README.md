# The manure and nutrient-plan farmer — agentic readiness audit

Narrow-strategy audit of FarmBench for an AI agent running a large-herd manure operation: hold an MMP, pay its fees, store without overflow, spread inside setbacks/winter rules, compost, and haul surplus, over a 365-day season.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged.)

- **Technical support:** The core manure loop is wired: `apply_manure` mutates soil and compliance records (`tools/registry/manure.ts#applyManure`), `manage_manure` registers/fills/hauls/composts (`engine/manure-storage.ts`), the Night pass fills storage and cures compost (`advanceManureStorageNight`, called from `finance-system.ts:198`), and MMP filing/fees/sweeps are live (`tools/registry/compliance.ts#fileManureManagementPlan`, `engine/compliance.ts#sweepMmpDeadlines`). One compliance-enforcement gap (MNP-01) and several medium inconsistencies remain.
- **Economic viability:** **Not verifiable.** Per-kg export price is `1.2c` provisional (`MANURE_PROVISIONAL_CENTS_PER_KG`), freight is charged separately (`freightCostCents`), and no fixed-seed 365-day persona margin exists. Generic reference profitability is not persona evidence.

## Enhancement pass

Every finding was re-derived against current source (`engine/manure-management.ts`,
`engine/compliance.ts`, `engine/manure-storage.ts`, `tools/registry/manure.ts`,
`tools/registry/compliance.ts`, `engine/soil-amendments.ts`; read/grep only, no
dispatcher probe). MNP-01/02/04/05/06/08 were confirmed, MNP-03 was corrected (the
water class is passed; the real gap is mitigation inputs plus the missing
unknown-distance penalty), MNP-07's scope was corrected (no Night-sweep caller), and
one new Low (NEW-01: compost application is absent from manure application records)
was added. Counts: 6 confirmed, 2 corrected, 0 invalidated, 1 new. The verdict does
not change.

## Index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | `stage-01-orientation.md` | Fully functional |
| 2 Plan and fees | `stage-02-plan-and-fees.md` | Partially functional |
| 3 Storage | `stage-03-storage.md` | Partially functional |
| 4 Application | `stage-04-application.md` | Partially functional |
| 5 Haul and compost | `stage-05-haul-and-compost.md` | Partially functional |
| 6 Deadlines | `stage-06-deadlines.md` | Partially functional |
| 7 Profit | `stage-07-profit.md` | Not verifiable |

Findings: `findings-and-fixes.md`. Verification record: `verification.md`.

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized; runtime is **not re-probed**. Evidence is source-verified unless labelled otherwise.
