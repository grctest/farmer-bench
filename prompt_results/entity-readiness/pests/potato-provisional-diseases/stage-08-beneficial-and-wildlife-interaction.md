# Stage 8: Beneficial and wildlife interaction — potato_pvy / potato_blackleg (provisional)

**Verdict: Partially functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| `beneficialSuppression` / `cropRelevantBeneficialSuppression` are live | `src/farmbench/engine/beneficials.ts:320-368; field-work.ts:424; agronomy.ts:1166` | source-verified | PF5 |
| No BENEFICIAL_PROFILES entry targets the audited id | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES:24-57` | source-verified | PF5 |
| `wildlifeFieldFactor` is live and uses `economicThresholdPressure` | `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor:430-462; agronomy.ts:1171` | source-verified | — |
| `beneficialFieldFactor` is the observation-facing helper | `src/farmbench/engine/beneficials.ts:268-288; field-work.ts:424` | source-verified | — |

## Complete trace

- **Public tool:** `release_beneficials` (beneficials.ts#releaseBeneficials:119) refuses incompatible crops with `INCOMPATIBLE_BENEFICIAL` before charge.
- **Live factor:** `fieldPestSuppression` (agronomy.ts:1166) passes the selected profile id into `beneficialFieldFactor`.
- **Wildlife:** Independent seeded factor applied at agronomy.ts:1171.
- **Ledger / NAV:** Beneficial release posts `crop_protection`/`cash` ledger entry; zero effect when no target guild exists.

## Findings raised in this stage

- PF5

## Regression proposals

- **Positive:** A release whose targets include the audited pest reduces suppression below 1 and improves persisted quality.
- **Negative:** A paid release on the host crop today returns `INCOMPATIBLE_BENEFICIAL` and posts no ledger entry (current state).
