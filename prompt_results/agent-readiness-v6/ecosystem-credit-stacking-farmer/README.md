# The ecosystem-credit stacking farmer (credits as the enterprise)

Static audit report for `prompts/scenario-prompts/101-ecosystem-credit-stacking-farmer.md`.
Re-derived source-first from the current tree on 2026-12-28.

## Fixed probe parameters

- **Seed:** `ecosystem-credit-stacking-20261228`
- **Ruleset:** `standard` difficulty, `full` observability
- **Opening scenario:** default opening farm (1 field `F-001`, 40 ac, 10,000,000 c cash)
- **Horizon:** 365 days (year 0), four phases/day
- **Runtime probe:** not executed (no operator authorization); all results are `source-verified`

## Overall verdict

**Conditionally viable at source; not verified end-to-end.**

- **Technical support:** all five stages are wired at source level — three
  programs load, distinct practice eligibility gates enrollment, the live
  verify tool binds evidence to persisted work orders and agent-filed logs,
  verification is once-per-program-year, settlement is once-only through a
  ledger key shared by the tool and both Night sweeps, and NAV books verified
  unsettled credits at par with a 50% forced-liquidation haircut.
- **Open defects:** 5 Medium and 5 Low findings. The most material are a
  cross-season evidence-year loophole (F1), destructive verify rejections (F2),
  misleading record-level enabling tools/deadlines (F3), annual enrollment
  accepting over-field acreage (F4), and a start-year-only stacking guard (F5).
- **Economic result:** not re-probed. Source arithmetic on the 40-acre opening
  field shows water-quality credits dominating the enterprise (+$4,220 gross
  margin), with biodiversity +$720 and carbon +$112 before input costs; those
  prices are low-confidence/uncalibrated (F9).
- **Verdict on "fully functional":** **No** — stages 1–5 pass exposure,
  reachability and settlement wiring, but stages 2/3/5 retain Medium gaps in
  evidence authority, cross-year stacking and recoverability.

## Report contents

- [verification.md](verification.md) — anchors, schemas, dispatcher path, resolved items
- [findings-and-fixes.md](findings-and-fixes.md) — 5 Medium / 5 Low findings with fixes and regression scenarios
- [stage-1-practice-mapping.md](stage-1-practice-mapping.md)
- [stage-2-evidence-authority.md](stage-2-evidence-authority.md)
- [stage-3-single-payment.md](stage-3-single-payment.md)
- [stage-4-permanence.md](stage-4-permanence.md)
- [stage-5-reachability.md](stage-5-reachability.md)

## Method

- Evidence classes: `source-verified` for all claims in this pass; no
  `runtime-probed` claims were made.
- Every cited `src/...ts#symbol` was checked for file presence, symbol
  presence, exported status and callers across `src/`.
- Tool registration, phase/availability predicates and exported schema keys
  were read from `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`
  and `exportToolSchemas`.
- Every cited `lat.md/...` path and `#Heading` anchor was checked against the
  current documentation tree.
- `prior/` and `probes/` (if present) were left untouched.
