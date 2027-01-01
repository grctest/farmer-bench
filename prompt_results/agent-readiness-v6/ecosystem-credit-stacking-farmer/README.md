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

**Implemented and verified at source level for all five stages.**

- **Technical support:** all five stages are wired end to end — three programs
  load, distinct practice eligibility gates enrollment, the live verify tool
  binds evidence to persisted work orders and agent-filed logs (year-bound),
  retryable verify failures leave the enrollment recoverable, verification is
  once-per-program-year, stacking guards cover the whole contract term, and
  settlement is once-only through a ledger key shared by the tool and both
  Night sweeps. NAV books verified unsettled credits at par with a 50% forced
  liquidation haircut.
- **Findings:** all ten original findings (5 Medium, 5 Low) are implemented and
  covered by regression tests in
  `tests/unit/agent-readiness-v6-ecosystem-credit-stacking-farmer.test.ts`.
  See [findings-and-fixes.md](findings-and-fixes.md#implementation-status).
- **Economic result:** not re-probed. Source arithmetic on the 40-acre opening
  field shows water-quality credits dominating the enterprise (+$4,220 gross
  margin), with biodiversity +$720 and carbon +$112 before input costs. All
  program prices and credit rates are now source-registered and banded (F9).
- **Verdict on "fully functional":** **Yes at source and integration-test
  level** — every stage is exposed, reachable, executed, effective, observable,
  recoverable and settled; a full fixed-seed 365-day dispatcher probe remains a
  separate runtime validation.

### Post-remediation findings status (2026-12-31)

| Finding | Severity | Status |
|---|---|---|
| F1 — Practice evidence not year-bound | Medium | Implemented and verified |
| F2 — Failed verify destroys the record for the crop year | Medium | Implemented and verified |
| F3 — Record next-step tool/deadline always settle | Medium | Implemented and verified |
| F4 — Annual enrollment accepts over-field acreage/missing practice | Medium | Implemented and verified |
| F5 — Cross-year stacking guard compares start year only | Medium | Implemented and verified |
| F6 — Exported snake_case schema keys not read by handlers | Low | Implemented and verified |
| F7 — Caller `cropId` not bound to the field or persisted | Low | Implemented and verified |
| F8 — Two programs share the same required action set | Low | Implemented and verified |
| F9 — Credit prices and rates under-registered at source | Low | Implemented and verified |
| F10 — Season enrollment ordering undocumented/inconsistent | Low | Implemented and verified |

### Pre-remediation audit snapshot (2026-12-28, preserved)

The original static audit recorded the following verdict before remediation:

- **Technical support:** all five stages wired at source level, with 5 Medium
  and 5 Low findings open (F1 cross-season evidence-year loophole, F2
  destructive verify rejections, F3 misleading record-level enabling
  tools/deadlines, F4 annual enrollment over-field acreage, F5 start-year-only
  stacking guard, plus F6–F10).
- **Verdict on "fully functional":** **No** — stages 1–5 passed exposure,
  reachability and settlement wiring, but stages 2/3/5 retained Medium gaps in
  evidence authority, cross-year stacking and recoverability.

The original per-stage documents (stage-1..stage-5) and
[verification.md](verification.md) preserve the pre-remediation audit evidence;
the implementation evidence is appended below and in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status).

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
