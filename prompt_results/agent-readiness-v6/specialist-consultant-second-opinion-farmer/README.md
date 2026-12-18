# Specialist-consultant second-opinion farmer — agent-readiness audit

**Persona.** An AI agent playing one full 365-day season whose narrow production strategy is to
routinely buy paid specialist consultations, resolve conflicting second opinions across domains,
and route decisions through a contract-review gate (specialty/contract sales) and a union-advice
gate (payroll). No other persona exercises advice staleness and multi-domain second-opinion
resolution.

## Verdict

- **Overall: Partially functional.** Booking, Night reply resolution, fee/settlement, freshness
  disclosure, the sale gate on four channels and the payroll gate are live and source-verified.
  Two of the five operational stages fail closed on the strategy's central promise: the
  second-opinion tool can clear a conflict hold from a **free seeded extension bulletin** instead
  of a second paid reply, and the contract-review gate is **absent from the two highest-volume
  grain outlets** (`sell_spot`, `settle_elevator`).
- **Technical support: Partially functional.** The consultation seam is registered, provider-visible,
  schema-closed, state-derived, Night-resolved, invariant-checked and observed. The gaps are in
  *which paths consume* the resolved advice, not in whether advice resolves.
- **Economic result: Not verifiable (source-only).** No 365-day attempt was run, no seed was
  consumed and no dispatcher probe was authorized. Source arithmetic can prove a trust-boundary
  bypass; it cannot prove persona profitability. The committed reference year is a different
  persona and must not be taken as proof for this strategy.

## Evidence basis (recorded on every artifact)

| Field | Value |
| --- | --- |
| chosen seed | `farmer-bench-111-second-opinion` (recorded for a future authorised probe; **not consumed**) |
| rulesetId | `realism_v1` (`src/farmbench/persistence/run-manifest.ts:95`) |
| opening scenario | `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`) |
| horizon | 365 days / 1,460 ticks / 4 phases per day |
| probe | **None.** No `bun test`, no check chain, no live model provider, no fixed-seed dispatcher probe. Runtime behaviour was not re-probed. |

Evidence classes used: **source-verified** (read from current `src/farmbench`), **committed-artifact**
(design docs / changelog / opening constants only — never used to prove current status),
**runtime-probed** (none), **historical** (the F111 IDs and leads named in the task prompt only).

## Stage documents

| # | Stage | Document | Stage verdict | Headline findings |
| --- | --- | --- | --- | --- |
| 1 | Booking | [stage-1-booking.md](stage-1-booking.md) | Fully functional | none |
| 2 | Reply | [stage-2-reply.md](stage-2-reply.md) | Fully functional | none |
| 3 | Second opinion | [stage-3-second-opinion.md](stage-3-second-opinion.md) | Partially functional | F111-01, F111-05 |
| 4 | Sale gate | [stage-4-sale-gate.md](stage-4-sale-gate.md) | Partially functional | F111-04 |
| 5 | Payroll gate | [stage-5-payroll-gate.md](stage-5-payroll-gate.md) | Functionally limited | F111-05 |

Cross-cutting deliverables: [findings-and-fixes.md](findings-and-fixes.md) (every finding with an
exact file/symbol fix and positive/negative regression scenarios, plus a *Resolved since prior
audit* section) and [verification.md](verification.md) (what was checked, how, and what remains
unproven).

## Finding summary

| ID | Severity | One-line |
| --- | --- | --- |
| F111-01 | **Medium** (still open, narrowed) | `resolveSecondOpinion` clears a conflict hold unconditionally from a free `extension_bulletin` draw when `secondId` is omitted — no second paid reply required. The earlier topic gate (agronomist/crop + nutritionist/nutrition only) is gone in current source. |
| F111-04 | **Medium** (still open) | `contractReviewBlock` is not called by `sell_spot` or `settle_elevator`, so an adverse or stale paid contract review does not gate the two main grain outlets. |
| F111-05 | **Low** (new) | `unionRepLabourBlock` ignores `secondOpinion.cleared`, so a reconciled union-rep verification hold still blocks payroll even though `consultEnablingTool` advertises `resolve_second_opinion`. |

No Critical or High finding was established. Both Medium findings are trust-boundary / coverage
gaps, not crashes or value-mint bugs.

## Scope and method notes

- Followed the prompt's trace: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeToolCore` →
  handler → engine mutation → Night caller → observation/invariant → ledger/NAV.
- Searched for live callers of every named helper; a constant, state field or notice with no live
  caller is not counted as an implemented loop.
- Prior-report leads (F111-01, F111-02, F111-04 and the remediation note) were treated as
  **historical** only; current status was re-derived from source. Resolved items are listed in
  `findings-and-fixes.md#resolved-since-prior-audit` and are not re-reported as open.
- Scope stayed on the consultation/advice loop and the two gates it feeds. Home life, succession,
  unrelated tech trees and hired-labour capacity simulation were out of scope. `plans/` and
  `deferred/` were not read. No source, test, catalog, configuration or `lat.md/` file was modified.
