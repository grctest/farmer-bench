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
| Repeatable | Partial | duplicate/stacking guards only in `enroll_ecosystem_market_season` (NEW-01) |

## Trace

- Tools: `enroll_ecosystem_market` (`src/farmbench/tools/registry/advanced-systems.ts:1579`) and the land-enterprise tool calling `enrollLandEnterprise` (`src/farmbench/tools/registry/land-enterprises.ts:44`).
- Handler: ecosystem enrollment checks `ecosystemFieldPracticeEligible` (`src/farmbench/tools/registry/advanced-systems.ts:1604`), builds an `ecosystemEnrollmentRecord` (`:1626`) and writes records (`:1688`). `enrollLandEnterprise` (`src/farmbench/engine/land-enterprises.ts:169`) validates field/acres, rejects duplicates, posts the annual payment ledger entry (`:229`).
- Source symbols: `src/farmbench/tools/registry/advanced-systems.ts:1579`; `src/farmbench/engine/land-enterprises.ts:169`.
- Evidence class: source-verified.

## Notes

Enrollment is a real state change gated by program practice/crop eligibility and duplicate/stacking guards (`ecosystemEnrollmentDuplicate`, `ecosystemStackingConflict`). `enrollLandEnterprise` is a distinct land-enterprise lease (easement/hunting), not the ecosystem credit program (Low, FB55-L1).

Enhancement pass: the duplicate/stacking guards live only in `enroll_ecosystem_market_season` (`src/farmbench/tools/registry/programs.ts:1060-1095`). The primary `enroll_ecosystem_market` (`src/farmbench/tools/registry/advanced-systems.ts:1604-1688`) has neither, so a repeat enrollment charges the fee again and poisons verification of every record on that field-year with `PROGRAM_CONFLICT` (`src/farmbench/engine/ecosystem-markets.ts:534-547`) - recorded as NEW-01 (Medium).
