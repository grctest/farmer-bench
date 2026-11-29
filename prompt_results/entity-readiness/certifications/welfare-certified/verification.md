# Verification — `welfare_certified` (re-run)

Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## What was re-derived from current source

- Catalog row and terms: `certifications.json:62-79` (committed-artifact); engine fallback `certifications.ts:29-41,163-173`.
- Status/transition/reachability: `certifications.ts:63-181,193-217,696-734`; confirmed `UNREACHABLE in a fresh 365-day run: transition_years 1 → certifiedAt = start+365, and days 1–365 all satisfy `certificationUnreachableThisRun:175-181`. This contradicts the prompt's "in-year reachable" guardrail.`.
- Practice/evidence/records/audit/resolver: `certifications.ts:303-379,381-425,442-496,510-694,884-1048` and all six sale callers.
- Tools: `tools/registry/certification.ts:42-439`, `tools/registry/observe.ts:1270-1295`, `observe-views.ts:642-666`.
- Settlement/durability: `finance/lending-night.ts:127-142`, `tick.ts:80-106`, `invariants-extra.ts:804-854`, `scoring.ts:632`.
- Program boundary (out of scope, live): `programs.ts:168,241,463,513,1219`.

## Prior findings checked and removed / reclassified

- CER-04, CER-06 and the live-helper checks removed: current source exposes the program once and every named helper has a caller.
- Prior "notice-only audit" claim removed: audited applications are suspended, violated and fined.
- Welfare CER-10 removed: `recordWelfareReputation` is now called by `send_to_processing`.

- Every retained finding was re-checked against current line-level source; stale line numbers were refreshed.

## Limitations

No fixed-seed dispatcher probe was authorized, so no enrolment, record, audit, sale or 365-day terminal state was executed; runtime is **not re-probed**.
Source-derived arithmetic (fee, premium, transition dates) proves only the computation, not that a seeded run reaches a certified sale.
Committed catalog/register rows are dated evidence; they do not prove today's source behaves identically.
For multi-year entities the 1–3 year transition arithmetic establishes in-run unreachability without a runtime probe.

Every material claim in this folder is tagged with the evidence class above. No runtime behavior is claimed as re-probed; committed artifacts are dated evidence only.
