# Stage 3 - Source register check

Trace asserting the source register; does it reject untagged constants?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `assertSourceRegister(SOURCE_REGISTER)` |
| Registration/availability | Called on every bundle build (`loader.ts:339`) and by `scripts/catalog_lint.ts:16`. |
| Handler | `assertSourceRecord` validates id, source, citation, tolerance, retrieval date, URL, unit and test id (`source-register.ts:1609-1643`). |
| Engine mutation | None. |
| Scheduler/Night caller | Load path (every run). |
| Persisted state/invariants | Throws `FarmBenchValidationError` on duplicate ids (`source-register.ts:1650`). |
| Observation/alert | Exception aborts load. |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/catalog/source-register.ts#assertSourceRegister`, `#assertSourceRecord` |
| Evidence class | source-verified |

## Trace

The assertion is live and fails on malformed or duplicated *register rows*. It does not
receive any catalog value, so it cannot reject a constant merely because that constant is
absent from the register. Required-id coverage is enforced separately against the
hand-maintained `REQUIRED_SOURCE_CONSTANT_IDS` (`loader.ts:340-348`).

## Result

Functional for register self-consistency; not a guard against untagged catalog constants
(see stage 6 and CPR-01).
