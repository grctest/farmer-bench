# Stage 13 - Invariants, guard paths and 365-day durability

Verdict: **Functional.** A certification-specific invariant validates applications, dates, fees and records; guard paths fail closed.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Certification invariant is wired into the hub | `state/invariants.ts` includes `assertCertifications` (from `invariants-extra.ts:882-940`) | source-verified |
| Application ids are unique and non-empty | `invariants-extra.ts:890-900` | source-verified |
| Acres positive, fee/record count safe integers | `:900-910` | source-verified |
| Records bounded and dated 1..365 | `:912-938` | source-verified |
| Wrong-phase paths fail safely | certification tools are `M/A/E`; `get_certifications` is `*`; dispatcher phase gate | source-verified |
| Incomplete-record and false-claim paths fail closed | premium withheld; audit suspension; fine | source-verified |
| State survives the year boundary | applications persist with absolute ordinals (`certificationOrdinal`) | source-verified |
| 365-day run reaches terminal state | not run in this audit | not re-probed |

## Trace

`runTick` -> Night audit -> invariant gate -> snapshot. Enrollment/sale -> handler mutation -> invariant.

## Notes

- No money mint was found: the premium is a price multiplier, fees are single postings, fines are once-marked.
- Duplicate records are a fraud-evasion gap, not an invariant violation (the records are individually valid).
