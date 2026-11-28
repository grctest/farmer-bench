# Function-size refactor — read-only audit (re-run 2026-11-28)

Re-run of the 800-line function gate audit against current source. No function was extracted; every refactor is a proposal in [findings-and-fixes.md](findings-and-fixes.md).

Role adopted: senior engineer doing a behavior-preserving refactor against `bun run function-size`, extracting only along existing responsibility seams and keeping RNG draw order, canonical serialization order and subsystem order byte-for-byte. Grounding docs read first: `lat.md/testing.md`, `lat.md/scripts-and-tooling.md`, `lat.md/design-decisions.md`, `lat.md/simulation.md`, `README.md`, `CONTRIBUTING.md`, plus the full non-test `lat.md/` corpus.

## Index

| Document | Prompt §3 step |
|---|---|
| [step-1-identify-oversized-functions.md](step-1-identify-oversized-functions.md) | Identify oversized functions |
| [step-2-map-responsibilities.md](step-2-map-responsibilities.md) | Map responsibilities / pure vs stateful phases |
| [step-3-extract-helpers.md](step-3-extract-helpers.md) | Proposed helper extractions |
| [step-4-preserve-order-and-draws.md](step-4-preserve-order-and-draws.md) | Preserve RNG draws, hash order, subsystem order |
| [step-5-cover-the-helpers.md](step-5-cover-the-helpers.md) | Test coverage for extracted branches |
| [step-6-validation.md](step-6-validation.md) | `function-size` / `check` / golden / reference evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked refactors + resolved items |
| [validation-evidence.md](validation-evidence.md) | Command outputs |
| [verification.md](verification.md) | Command ledger and blockers |

## Verdict

**Gate still red; no split landed.** A faithful reimplementation of `scripts/check-function-length.ts` over 618 files finds **12 functions over 800 lines** (largest 1,193), with empty exception maps. `lat.md/code-quality-improvements.md:50` records module splits as deliberately not applied. The prompt-named anchors are small and are **not** extraction targets. [runtime-probed / committed-artifact]

## Evidence labels

- **[source-verified]** — direct read of `src/`, `scripts/`, `lat.md/` on 2026-11-28.
- **[runtime-probed]** — faithful gate reimplementation under Node; `lat check`, `tsc`, `biome`.
- **[committed-artifact]** — `lat.md/code-quality-improvements.md`, `package.json` scripts.

## Blockers

`bun` not installed → canonical `bun run function-size`, `bun run check`, golden and reference-year checks not executed. Fixed seed `--seed 1`; no live model provider.
