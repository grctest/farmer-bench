# Stage 2 - Application

Call `createCertificationApplication`; is it exposed and does it mutate real state?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Tool | `apply_certification` (aliases `certification`, `program`, `acres`) | `src/farmbench/tools/registry/certification.ts:88-109` | source-verified |
| Engine call | `createCertificationApplication({id, definition, clock, acres})` | `src/farmbench/tools/registry/certification.ts:151-156` | source-verified |
| Fee posting | debit `marketing`, credit `cash` | `src/farmbench/tools/registry/certification.ts:193-208` | source-verified |
| State mutation | appends application, updates ledger and cash | `src/farmbench/tools/registry/certification.ts:210-225` | source-verified |
| Guards | enrolled, acres, reachability confirm, practice, funds | `src/farmbench/tools/registry/certification.ts:120-192` | source-verified |

## Trace

The tool is exposed, validates acres against total field acres, charges a real fee, and persists
the application plus the updated ledger. It is not a notice-only action.

## Verdict

Fully functional.
