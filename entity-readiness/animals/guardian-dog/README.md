# Guardian dog — individual-entity audit index

Entity: `guardian_dog` working animal ("Guardian dog"). Source-first audit of `/workspace/farmer-bench` at the current working tree. No dispatcher probes, no `bun test`, no full check chain, no live providers were run.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — a real purchased herd, paid walk chore, night passes, ledger, observation and invariants exist, but the defining predation-protection effect does not reach the guarded enterprises. |
| Economic result | **Not viable by source derivation; not runtime-probed** — the 40,000¢/head cost, feed and walk wages are real outflows, while avoided predation loss in a protected herd is provably zero under the current wiring. |

## Evidence labels

- `[S]` **source-verified** — derived from current `src/` and catalog JSON read directly.
- `[A]` **committed-artifact** — dated artifact (e.g. reference baseline) used only as context, not proof of today's behavior.
- `[H]` **historical** — prior audit / changelog text used only to preserve IDs or context.
- Runtime: **not re-probed**. No claim of runtime success is made anywhere in this folder.

## Persona / frame recorded for any evidence used

- Fixed seed: **seed 3** for any committed reference value mentioned; all engine findings are seed-independent source derivations and need no seed.
- Ruleset: `standard`. Opening scenario: buy a `guardian_dog` herd, register predation on a protected herd, walk dogs. Horizon: 365 days / 1460 ticks / 4 phases.
- No fixed-seed dispatcher probe was authorized or executed.

## Stage documents

| Stage | File | Bottom line |
|---|---|---|
| 1 Identity, catalog, acquisition | `stage-1-identity-catalog-acquisition.md` | Catalog + 40,000¢ cost real; 0–4 cap **not enforced** (fallback 100); no persisted working-animal flag read by predation. |
| 2 Housing and siting | `stage-2-housing-siting.md` | No dog housing entry; missing caps default to 100 and are safe but unlimited-ish; no yard/shelter model from buy path. |
| 3 Ration and nutrition | `stage-3-ration-nutrition.md` | Missing ration handled safely (no mint/crash); feed 0.5 kg + water 4 L + manure 0.5 kg/day persisted in tick; storage seam overstates manure 50×. |
| 4 Weather and thermal | `stage-4-weather-thermal.md` | Generic thermal path applies to all herds including dogs; no dog-specific shelter/yard state; notices exist. |
| 5 Health and biosecurity | `stage-5-health-biosecurity.md` | Treatment/death state exists but predation reduction ignores health and head — a dead dog still "protects". |
| 6 Lifecycle timing: none | `stage-6-lifecycle-none.md` | Breeding/gestation correctly rejected; growth curve absent and handled. Pass. |
| 7 Daily chores | `stage-7-daily-chores.md` | Paid walk exists in `SPECIES_CHORES` (not `CARE_TASK_SPECS`), binds labour in ledger, stamps freshness; chore id missing from provider schema. |
| 8 Products and grading: none | `stage-8-products-none.md` | No saleable dog product anywhere; sale paths reject. Pass — money-mint check clean. |
| 9 Sell / cull / price | `stage-9-sell-cull-price.md` | Sale rejected; no receivable; second 60,000¢ "guardian control" price is a money sink. |
| 10 Byproducts and manure | `stage-10-byproducts-manure.md` | Tick manure 0.5 kg/day correct; storage/manure-profile seam maps dog → beef baseline (25 kg/day). |
| 11 Death, disposal, disease | `stage-11-death-disposal.md` | Mortality/disposal real; dead dog does **not** stop protecting; no receivable possible. |
| 12 Profit, invariants, seam proof | `stage-12-profit-seam.md` | **Decisive failure**: no cross-herd predation reduction; dog changes no protected-enterprise loss figure. |

## Cross-cutting

- `findings-and-fixes.md` — ranked findings with exact fix symbols and positive/negative regression scenarios.
- `verification.md` — what was read, what was traced, what was not run, and confidence limits.

## Evidence invariants used throughout

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. A helper, constant, state field or notice with no live caller is reported as not an implemented loop.
