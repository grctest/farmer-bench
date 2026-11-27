# The malting barley settlement farmer — agentic readiness audit (v2)

Re-audit under one narrow lens: protein, moisture and germination decide contract vs feed price. Nitrogen math outside a malting sale and general crop grading are out of scope.

## Scope and method

- Read-only grounding in non-test `lat.md` docs ([[lat.md/marketing-channels#Marketing channels#Specialty contracts]], [[lat.md/crops#Crops and soil#Crop quality and rotation memory]], [[lat.md/catalog-domains#Catalog domains#Products, markets, and finance]], [[lat.md/validity-evidence]], [[lat.md/agent-readiness]]) plus root `README.md`; plans/deferred/tests/cache docs excluded.
- Symbols opened in current source: `maltingBarleyQuality`/band constants (`src/farmbench/engine/crop-quality.ts:1534-1600`), harvest persistence (`src/farmbench/engine/crop-completion.ts:1806-1823,2250-2275`), `maltingBarleySettlementCents`/`maltingContractClaimStatus` (`src/farmbench/engine/specialty-contracts.ts:423,479`), constants (`src/farmbench/engine/market-sale-paths.ts:293-294`), sale tool (`src/farmbench/tools/registry/markets-specialty.ts:1423-1564`).
- **Runtime probe: attempted, not completed.** Three fixed-seed `bun src/farmbench/cli.ts --help` attempts (working bun 1.3.14 at `/home/opencode/.npm/_cacache/_npx/60c3515df86f25b1/node_modules/@oven/bun-linux-x64-baseline/bin/bun`; `bun`/`tsx` are not on PATH) each aborted with `error: EIO reading ".../src/farmbench/cli/commands/<random>.ts"` before any tool call. Copying `src/` out of the mount also failed with EIO. No runtime result is claimed: every finding below is **source-verified** (definition + live-caller chain in current `src/`) or **artifact-verified** (`docs/reference/scripted-year-baseline.json`, `src/farmbench/runner/scripted.ts`). No live model provider was invoked.

## Verdict

**Partially ready.** Quality formation, persisted rotation memory, spec gating and spec-driven cash are genuinely wired, and caller prices are rejected. Gaps: observation reports a zero premium for grade-only malting lots, the constant definition site moved, and no seed-1 artifact proves the in-spec vs feed cash delta.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Spec band readable; observed premium wrongly 0. |
| 2. Quality | [stage-2-quality.md](stage-2-quality.md) | Quality formed from N/timing and persisted. |
| 3. Premium constants | [stage-3-premium-constants.md](stage-3-premium-constants.md) | Live in `market-sale-paths.ts`, applied twice. |
| 4. Settlement | [stage-4-settlement.md](stage-4-settlement.md) | Contract vs feed price posts real cash. |
| 5. Claim status | [stage-5-claim-status.md](stage-5-claim-status.md) | Specific readable rejection gate. |
| 6. Rotation memory | [stage-6-rotation-memory.md](stage-6-rotation-memory.md) | N/timing survive in harvest report. |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | Runtime cash comparison blocked. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Reference scenario never settles malting. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-06. |

## Cross-cutting facts

- Quality chain: `field.proteinInputs` → `barleyProteinPctFromNitrogen` → `maltingBarleyQuality` (`crop-completion.ts:1816`) → persisted `harvestReport` (`:2250-2275`) → `maltingContractClaimStatus` (`markets-specialty.ts:1454`) → `maltingBarleySettlementCents` (`:1541`).
- Premium/feed constants: `MALTING_PREMIUM_CENTS_PER_BU = 150`, `MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40` at `market-sale-paths.ts:293-294`.

