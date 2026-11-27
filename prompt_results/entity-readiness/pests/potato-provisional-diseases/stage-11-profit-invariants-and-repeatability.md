# Stage 11: Profit, invariants and repeatability — potato_pvy / potato_blackleg (provisional)

**Verdict: Partially functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| `runTick` validates invariants each tick | `src/farmbench/engine/tick.ts#runTick:80-106` | source-verified | — |
| `assertStateInvariants` recomputes resistance | `src/farmbench/engine/state/invariants.ts:500, #assertStateInvariants:104` | source-verified | — |
| NAV includes inventory/structures | `src/farmbench/engine/scoring.ts#collectRawSums:540-565, #computeNav:757` | source-verified | — |
| No runtime 365-day probe was authorized | `This audit` | source-verified | PF1/PF7/PF8 |

## Complete trace

- **Tick:** `runTick` advances phase, runs canonical systems, asserts invariants.
- **Scoring:** `scoreFarmRun` calls `computeNav` on opening and terminal states (scoring.ts:968-990).
- **Year boundary:** Beneficial releases are year-scoped (`isActiveBeneficialRelease`); resistance derives from completed work orders across years.
- **Economics:** Not demonstrated: no fixed-seed 365-day probe; entity-specific cost/loss paths are absent or provisional as recorded above.

## Findings raised in this stage

- PF1
- PF2
- PF6

## Regression proposals

- **Positive:** With operator authorization, a fixed-seed 365-day season books the entity's control cost and loss, and a second season preserves resistance state with invariants holding.
- **Negative:** Today no source path books the audited entity's published cost/loss for potato PVY/blackleg or waterhemp, and sunflower sclerotinia is unbooked (current defects).
