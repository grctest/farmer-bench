# Findings and fixes - manure lagoon (`lagoon`)

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime **not re-probed**. Every finding below is **source-verified**.

Summary: 1 Critical, 0 High, 6 Medium, 3 Low.

---

## LAG-01 - MMP filing can violate the plan invariant and fault the harness

- Severity: Critical
- Evidence: source-verified
- Symbols: `tools/registry/compliance.ts:174`,
  `engine/manure-management.ts:246-258`,
  `engine/state/manure-invariants.ts:214-215`.
- Why it matters: a lagoon or herd combination that makes the operation
  MMP-applicable while the persisted design capacity stays <= 500 AU writes a
  filing the invariant rejects (`TypeError: manure management plan filing is
  invalid`), faulting the harness.
- Exact fix: persist `status.effectiveAnimalUnits` on the filing (or relax the
  invariant to validate the persisted effective AU), and use the same authority
  in `sweepMmpDeadlines` (`engine/compliance.ts:653-655,714-716`).
- Positive regression: effective AU > 500 with design 400; filing succeeds and
  invariants pass.
- Negative regression: a non-positive filing capacity is still rejected.

## LAG-02 - Construction-review notice points to `file_report`, which silently no-ops

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/observe-alerts.ts:3360-3361`,
  `tools/registry/compliance.ts:499-598`,
  `tools/registry/finance-filings.ts:32-76`.
- Why it matters: for a lagoon at or above 1,000 AU the construction-review
  duty is real and carries a 25,000c penalty, but the advertised
  `file_report` has no construction-review branch and returns `OK` without
  state change, so an agent can believe it complied when it did not.
- Exact fix: map the notice to `record_construction_review`, or add a
  `construction_review` `report_type` that calls `recordConstructionReview`.
- Positive regression: after recording the review, the Night check posts no
  penalty.
- Negative regression: an unmapped notice resolves to `undefined`, not a
  silent wrong tool.

## LAG-03 - Same-day repeated compost application applies nutrients without a second cost

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/soil-amendments.ts:253-261`,
  `engine/manure-storage.ts:1056-1108`.
- Why it matters: the amendment idempotency guard returns `costCents: 0` for a
  same-day repeat, but the compost path still applies the second windrow's
  nutrients and deletes it: an exploitable nutrient mint.
- Exact fix: short-circuit `applyFinishedCompost` when the amendment write was
  an idempotent no-op, returning a specific code without nutrients or windrow
  removal.
- Positive regression: windrows applied on different days each charge and each
  add nutrients.
- Negative regression: a same-day repeat changes neither nutrients nor windrow
  count and returns a non-OK code.

## LAG-04 - Compost from an unsupported feedstock species is consumed for no nutrients

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-application.ts:449-453`,
  `engine/manure-storage.ts:1035-1108`.
- Why it matters: an unprofiled species (e.g. sheep) yields null nutrients, yet
  the windrow is deleted and the amendment cash is charged.
- Exact fix: return `UNSUPPORTED` before charging when
  `manureProfileIdForSpecies(windrow.feedstockSpeciesId) === null`.
- Positive regression: a supported species applies nutrients.
- Negative regression: an unsupported species keeps the windrow and posts no
  ledger entry.

## LAG-05 - Compost outlet is gated differently from `apply_manure`

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:998-1051` vs
  `tools/registry/manure.ts:324-330,552-591`.
- Why it matters: unknown setback distances are not penalised and the winter
  rule uses storage-only AU in the compost path, weakening the same gates that
  `apply_manure` enforces.
- Exact fix: one shared `manureApplicationGate` helper for both outlets,
  including the unknown-distance penalty and `effectiveAnimalUnits`.
- Positive regression: unknown distances get the same cut in both outlets.
- Negative regression: known compliant distances get no cut in either.

## LAG-06 - `manure_storage` waste duty is never enforced or charged

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/waste-system.ts:86,100,110-122,634-659`;
  `tools/registry/operations.ts:199-204,329-336`.
- Why it matters: the duty is published and priced but never enters
  `missedDuties` and cannot be charged, so the lagoon's freeboard duty has no
  consequence.
- Exact fix: add `manure_storage` to the Night missed set when a facility is
  above freeboard (reuse `manureStorageSafe`), and let the waste tools charge it.
- Positive regression: a lagoon above 90% fill incurs the duty on inspection.
- Negative regression: a lagoon below freeboard never incurs it.

## LAG-07 - Freeboard alert branch is unreachable

- Severity: Medium
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:1143-1168`.
- Why it matters: the `else if (!manureStorageSafe(...))` branch is only reached
  when `fill < 0.8`, where the 10% freeboard check is always satisfied, so the
  advertised freeboard alert can never fire.
- Exact fix: make the freeboard alert a separate `if`, or lower its threshold
  below the near-capacity cut.
- Positive regression: a lagoon at 95% fill emits both alerts.
- Negative regression: a lagoon at 10% fill emits neither.

## LAG-08 - Facility condition decays with no repair path

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/finance/structure-wear-night.ts:11,38-56`;
  `engine/scoring-nav-helpers.ts:58-70`; `tools/registry/machinery-repair.ts:410-470`.
- Why it matters: condition loses 0.5 points every 30 days and permanently
  derates NAV, but `repair_structure` only repairs `state.structures`.
- Exact fix: extend `repair_structure` or add `manage_manure action=repair` for
  manure facilities.
- Positive regression: repairing a worn lagoon restores condition and NAV.
- Negative regression: an unknown facility id returns `UNKNOWN_ID` with no cash
  change.

## LAG-09 - MMP overdue alert clears after the penalty, while the fee is still unpaid

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/manure-storage.ts:1270-1283`, `engine/compliance.ts:649-713`,
  `engine/manure-storage.ts:1296-1301`.
- Why it matters: `mmpCadenceView` skips a year once `mmp_penalized:<year>` is
  recorded, hiding the still-unpaid annual update; `mmpOverduePenaltyCents` is
  an uncalled wrapper.
- Exact fix: distinguish penalized from paid and keep the alert until
  `lastAnnualFeePaidYearIndex` catches up; delete or wire the wrapper.
- Positive regression: after the penalty the alert remains with a
  penalized-but-unpaid message.
- Negative regression: after filing the annual update the alert clears.

## LAG-10 - Prompt premise: three tables do not all load `lagoon`

- Severity: Low
- Evidence: source-verified
- Symbols: `engine/manure-application.ts:37-66`,
  `engine/waste-system.ts:758-810`,
  `engine/manure-storage.ts:89-93,317-323`.
- Why it matters: the premise conflates the overflow-fine kind table, the
  registration cost table and unrelated profile/duty tables.
- Exact fix: correct the prompt/design text to name each table's key space and
  state that the 0.8c/kg lagoon price is a registration cost.
- Positive regression: documentation names each table accurately.
- Negative regression: link validation still resolves the cited symbols.
