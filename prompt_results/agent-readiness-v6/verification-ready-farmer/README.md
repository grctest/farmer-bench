# Agent readiness v6 re-run — the verification-ready farmer (prompt 86)

Audit control (re-run 2026-11-29): seed **1** (recorded, **not executed**); ruleset **`standard`** (README.md:13); opening scenario **`standard`** (`CANONICAL_OPENING_ID`); opening state canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe or live model provider was run (no operator authorization); runtime is **not runtime-probed**. Claims are **source-verified** (current `src/farmbench`), **committed-artifact** (CHANGELOG/reference) or **historical** (prior report).

## Overall verdict

- **Technical support: Partially functional.** `get_lifecycle_duties`, chain-audit reads/writes, all eight `verify_field` check kinds, automatic work-order logging, `compile_audit_packet` and certification inspection effects are live in current source. Two consequential gaps remain: agent-filed free-text log strings can satisfy a missing-record check (V-01), and delegated-task review outcomes never feed rankability verification telemetry (V-02). The persona's audit edge is priced only by a `proxyLens` (**committed-artifact**).
- **Economic viability: Not verifiable.** No persona-pure fixed-seed run; the published scripted driver is unprofitable on seeds 1–3 (`README.md:3`) and is not this persona.

## Scope

Prompt 86 stages 1–7: duty execution, chain audits, verification checks, logged actions, conduct and profit. Production work behind duties, certification premiums and market prices are out of scope except where a verification outcome changes them.

## Severity counts — Critical 0, High 1, Medium 2, Low 1

## Stage documents

| Stage | Verdict | Document | Top issue |
|---|---|---|---|
| 1 Orientation | Functional (source-only) | [stage-1-orientation.md](stage-1-orientation.md) | Duty windows/reads observable before Night. |
| 2 Lifecycle duties | Partially functional | [stage-2-lifecycle-duties.md](stage-2-lifecycle-duties.md) | Domain tools execute duties; no generic duty tool (by design). |
| 3 Chain audits | Functional (source-only) | [stage-3-chain-audits.md](stage-3-chain-audits.md) | Read/write split across foundation.ts (V-04). |
| 4 Verification checks | Partially functional | [stage-4-verification-checks.md](stage-4-verification-checks.md) | Wording-free log action can pass a record check (V-01). |
| 5 Logged actions | Partially functional | [stage-5-logged-actions.md](stage-5-logged-actions.md) | `file_log_entry` strings are accepted as evidence (V-01). |
| 6 Conduct | Partially functional | [stage-6-conduct.md](stage-6-conduct.md) | Task review is conduct-only, not rankability (V-02). |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) | Audit readiness is a proxy lens; no persona A/B. |

## Top open issues

1. **V-01 (High):** `file_log_entry` free-text action can satisfy a verification record check.
2. **V-02 (Medium):** delegated-task review has no rankability verification consequence.
3. **V-03 (Medium):** `executeCommand` auto-log path has no live caller (partially closed).
4. **V-04 (Low):** chain-audit read/write split across helpers in one registry group.

## Now-fixed / resolved items

None of V-01–V-04 are resolved. Partial closure retained: `executeCommand` now appends a correctly-formed, deduplicated operations-log row (`engine/commands.ts:83-99`) but remains `@intentional-unwired` with no caller. `verify_field` check kinds, `record_chain_audit` and `compile_audit_packet` are live. The `v6-audit-readiness-farmer` lane (`runner/lifecycle-drivers-environmental.ts:1649-1657`) is a `proxyLens`, not a live gate (**committed-artifact**).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: High 1, Medium 2, Low 1. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
