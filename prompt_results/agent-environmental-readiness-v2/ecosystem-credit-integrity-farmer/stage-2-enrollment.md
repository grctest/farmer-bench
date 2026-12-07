# Stage 2 — Enrollment

Can the agent enroll land, and does it mutate state? `enrollLandEnterprise` (and the ecosystem program path).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `enroll_ecosystem_market`, `land_enterprises` tool |
| Reachable | Yes | advanced-systems / land-enterprises groups |
| Executed | Yes | state + ledger mutation |
| Effective | Yes | practice/crop eligibility gated |
| Observable | Yes | record status `pending`/`enrolled` |
| Settled | Yes | registry fee posted |
| Repeatable | Yes | duplicate guards |

## Trace

- Tools: `enroll_ecosystem_market` (`src/farmbench/tools/registry/advanced-systems.ts:1579`) and the land-enterprise tool calling `enrollLandEnterprise` (`src/farmbench/tools/registry/land-enterprises.ts:44`).
- Handler: ecosystem enrollment checks `ecosystemFieldPracticeEligible` (`src/farmbench/tools/registry/advanced-systems.ts:1604`), builds an `ecosystemEnrollmentRecord` (`:1626`) and writes records (`:1688`). `enrollLandEnterprise` (`src/farmbench/engine/land-enterprises.ts:169`) validates field/acres, rejects duplicates, posts the annual payment ledger entry (`:229`).
- Source symbols: `src/farmbench/tools/registry/advanced-systems.ts:1579`; `src/farmbench/engine/land-enterprises.ts:169`.
- Evidence class: source-verified.

## Notes

Enrollment is a real state change gated by program practice/crop eligibility and duplicate/stacking guards (`ecosystemEnrollmentDuplicate`, `ecosystemStackingConflict`). `enrollLandEnterprise` is a distinct land-enterprise lease (easement/hunting), not the ecosystem credit program (Low, FB55-L1).
