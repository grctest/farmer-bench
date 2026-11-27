# The specialty contract farmer — agentic readiness audit (v2)

Re-audit under one narrow lens: specialty programmes require filed documents and identity gates, and caller marks must be ignored. General certification upkeep and grain grading are out of scope.

## Scope and method

- Read-only grounding in non-test `lat.md` docs ([[lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation]], [[lat.md/marketing-channels#Marketing channels#Specialty contracts]], [[lat.md/catalog-domains#Catalog domains#Products, markets, and finance]], [[lat.md/tool-domains#Tool domains#Schema fallbacks]], [[lat.md/agent-readiness]]) plus root `README.md`; plans/deferred/tests/cache docs excluded.
- Symbols opened in current source: `SPECIALTY_PROGRAMME_TERMS`/`specialtyIdentityGates`/`identityPreservedSettlementCents`/`cleanoutComplete` (`src/farmbench/engine/specialty-contracts.ts:247,323,638,1128`), `deriveIdentityRecord`/`specialtyMarketToolEntries` (`src/farmbench/tools/registry/markets-specialty.ts:286,396`), and the Night gate caller (`src/farmbench/engine/market-system.ts:1167`).
- **Runtime probe: attempted, not completed.** Three fixed-seed `bun src/farmbench/cli.ts --help` attempts (working bun 1.3.14 at `/home/opencode/.npm/_cacache/_npx/60c3515df86f25b1/node_modules/@oven/bun-linux-x64-baseline/bin/bun`; `bun`/`tsx` are not on PATH) each aborted with `error: EIO reading ".../src/farmbench/cli/commands/<random>.ts"` before any tool call. Copying `src/` out of the mount also failed with EIO. No runtime result is claimed: every finding below is **source-verified** (definition + live-caller chain in current `src/`) or **artifact-verified** (`docs/reference/scripted-year-baseline.json`, `src/farmbench/runner/scripted.ts`). No live model provider was invoked.

## Verdict

**Partially ready.** Terms, gates, identity derivation, price rejection and premium/discount settlement are genuinely live and fail closed; caller marks are ignored. Gaps: the doc-named `cleanoutComplete` helper is dead, IP lots stamped by settlement disappear from the observation slice, some tool schemas are thin, and the reference scenario does not call a specialty tool.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Terms readable; stamped IP lots filtered from opportunities. |
| 2. Terms | [stage-2-terms.md](stage-2-terms.md) | One terms array consumed by all live paths. |
| 3. Identity gates | [stage-3-identity-gates.md](stage-3-identity-gates.md) | Gates fail closed; `cleanoutComplete` dead. |
| 4. Caller marks | [stage-4-caller-marks.md](stage-4-caller-marks.md) | Identity rebuilt from state; marks ignored. |
| 5. Settlement | [stage-5-settlement.md](stage-5-settlement.md) | Premium/failed discount post real cash. |
| 6. Tools | [stage-6-tools.md](stage-6-tools.md) | Registered; some provider schemas thin. |
| 7. Probe | [stage-7-probe.md](stage-7-probe.md) | Rejections source-verified; runtime probe blocked. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Reference scenario never calls a specialty tool. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-07. |

## Cross-cutting facts

- Live gate chain: `specialtyIdentityGates` (`specialty-contracts.ts:1128`) ← `specialty-contracts.ts:1132` terms ← `markets-specialty.ts:1174-1190` `deriveIdentityRecord`/`passedSpec`; the same gate is called by `market-system.ts:1167` at Night.
- Registry spread: `specialtyMarketToolEntries` at `registry.ts:163`.

