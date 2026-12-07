# Stage 2 - Conservative sizing

Does the estimator over-count before serialization, so an under-cap estimate guarantees an under-cap payload?

## Evidence matrix

| Value | Counted as | Actual max | Conservative |
| --- | --- | --- | --- |
| number | 24 | 24 (`-1.797...e+308`) | yes (`dispatcher-transcript.ts:138-139`) |
| string | `Buffer.byteLength(JSON.stringify(s))` | exact | yes (`:136-137`) |
| boolean | 5 | 5 | yes (`:140-141`) |
| null | 4 | 4 | yes (`:134-135`) |
| object/array | 2 + keys + commas | braces/brackets + commas | yes (`:144-158`) |
| undefined/function/symbol | 4 | omitted or `null` | yes (`:159-162`) |
| cycle / BigInt | `limit + 1` | unserializable | yes (`:142-145`) |

## Trace

- Numbers are always charged 24 bytes, the maximum length of a JSON double, so an integer or short decimal is over-counted.
- Strings use the exact JSON-encoded byte length; keys add their encoded length plus the colon.
- The estimate bails at `limit + 1` on a repeated object (cycle) or BigInt, so it never under-reports an unserializable value.
- Therefore `estimate <= limit` implies the serialized form is under the limit; `boundToolResultData` also double-checks the real byte length after serialization (`:267-268`) and returns the original when it fits. This stage is fully functional.
