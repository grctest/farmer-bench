# Verification

Run on 2026-12-29 against the current `src/` and `lat.md/` tree, with fixed-seed `--seed 1` dispatcher probes. No `src/`, test, catalog, config or `lat.md/` file was modified.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `runtime-probed` | Fixed-seed (`seed: '1'`) run through `createRun` → `createSession` → `invokeTool` / registry helpers | Stages 1–8, findings 1 and 4 |
| `source-verified` | File/symbol inspected in the current tree, with live-caller chain | Stages 1–8, findings 1–5 |
| `unit-test` | Existing test executed and passing | `tests/unit/tools/tool-name-surface.test.ts` |
| `year-scale-artifact` | Committed seed-1 artifact inspected, no live full-year run | Limitation note below |

## Commands and results

```
bun test tests/unit/tools/tool-name-surface.test.ts
→ 11 pass, 0 fail (1,684 expect() calls)
```

Probes (all seeded `1`, all exit 0):

```
bun prompt_results/agent-extra-readiness/information/registry-visibility-farmer/probes/probe-registry-visibility.seed1.ts
bun prompt_results/agent-extra-readiness/information/registry-visibility-farmer/probes/probe-decision-effect.seed1.ts
bun prompt_results/agent-extra-readiness/information/registry-visibility-farmer/probes/probe-alias-and-phase.seed1.ts
bun prompt_results/agent-extra-readiness/information/registry-visibility-farmer/probes/probe-night-gating.seed1.ts
```

Outputs are stored beside the scripts as `*.seed1.out`.

## What the probes exercised

1. **Registry declaration** — membership, duplicate count, placeholder flag, declared phase.
2. **State gating** — `availableToolsForState` vs `availableTools(session)` in morning, afternoon, evening and simulated reflection.
3. **Provider view** — `providerVisibleTools` count (533 = 526 registry + 7 aliases), zero placeholders, zero filtered registry tools.
4. **Discovery** — `buildDayPrompt` `Available tools:` line and `providerToolsForSession` native schemas in each phase; `get_observation` envelope `availableTools`.
5. **Invocation** — real `ok` envelopes, state delta, network snapshot after scouting.
6. **Alias** — all 7 aliases resolve; `get_field_weather` dispatch; `canonicalToolCode` result-code mapping vs tool-name pass-through.
7. **Phase transition** — real `end_phase` morning → afternoon → evening; reflection gating; forced night state.
8. **Decision effect** — `sprayThresholdBlock` before/after `scout_field_visit` on a corn stand, plus the live `spray_field` caller chain.

## Year-scale limitation

A full 365-day live dispatcher year was **not** executed: the simulation is expensive in this environment (roughly 10 s+ per simulated day in a 4-phase loop, and the committed tick benchmark records ~2.4M ms for 1,460 ticks). Year-scale evidence is therefore taken from the committed seed-1 artifacts and source, not from a new live year:

- `realism/bench/bench.json` — seed `1`, `mode: "full-year"`, 1,460 ticks (365 days × 4 phases), `finalStateHash: a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`, single realism mode at 1 m / zones / grid enabled (committed 2026-12-01).
- `docs/reference/scripted-year-baseline.json` — 365-day, seed-1 `scripted_farm_year` attempt with `finalHash: 362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`. Note: that broad scripted driver reports `harvestedCropLots: 0` and negative profit for all three seeds; it is a driver-level baseline, outside this narrow registry-visibility lens, and is cited only as evidence that the 365-day engine/season machinery runs and settles.

The interactive probes cover day 1 morning/afternoon/evening, reflection and a forced night state, which is enough to verify the phase/state gating and discovery contract for the two target info tools; they do not prove long-horizon behavior of every tool.

## Environment note

`bun --version` in this workspace reported `1.5.0` while `package.json` pins `bun@1.3.14`. The gating tests and probes ran without failures; no behavioural difference was observed in this slice.

## Existing contract tests

`tests/unit/tools/tool-name-surface.test.ts` (11 tests, all passing) asserts:
- exported schema names equal `providerVisibleTools()`;
- every exported name resolves and passes `isAgentAdmitted`;
- the V9 boundary evidence is consistent;
- every alias resolves and dispatches without `UNKNOWN_TOOL` / `PHASE_NOT_ALLOWED`;
- aliases follow canonical phase/state gates;
- information-domain tools survive the 200-name prompt slice;
- `placeholder`/`agentSafe` are enforced by `isAgentAdmitted`.

## Files written

- `README.md`
- `verification.md`
- `findings-and-fixes.md`
- `01-registry-declaration.md` … `08-evidence-settlement.md`
- `probes/probe-registry-visibility.seed1.{ts,out}`
- `probes/probe-decision-effect.seed1.{ts,out}`
- `probes/probe-alias-and-phase.seed1.{ts,out}`
- `probes/probe-night-gating.seed1.{ts,out}`


---

## Implementation verification (2026-12-30)

Run against the current tree after implementing the findings. The original verification log above is preserved. Fresh probe outputs are stored as `*.seed1.fixed.out` so the original `*.seed1.out` evidence stays intact.

### Commands and results

```
bun test tests/unit/tools/tool-name-surface.test.ts
→ 16 pass, 0 fail (3,476 expect() calls)
```

New regression tests in that file:
- `night discovery hides mutation tools and keeps read-only reads`
- `state discovery admits only provider-visible tools`
- `information-domain priority names are registered canonical tools`
- `placeholder tools stay registered but never provider-visible`
- `canonicalToolCode normalizes result codes, not tool-name aliases`

```
bun prompt_results/agent-extra-readiness/information/registry-visibility-farmer/probes/probe-night-gating.seed1.ts
→ probes/probe-night-gating.seed1.fixed.out
```

Fixed night result: `availableToolsForState(..., 'night')` = 186, `scoutListed: false`, `networkListed: true`; native schemas and prompt line exclude `scout_field_visit`; `get_info_network` → `ok: true`, `scout_field_visit` → `ok: false, code: PHASE_NOT_ALLOWED`. `availableTools(session)` = 455 (night-declared reads/clock tools plus dry-run-capable preview tools, which remain callable with `dry_run: true`).

```
bun prompt_results/agent-extra-readiness/information/registry-visibility-farmer/probes/probe-alias-and-phase.seed1.ts
→ probes/probe-alias-and-phase.seed1.fixed.out
```

Fixed registry sets: `infoDomainUnregistered: []`, `infoDomainNotProviderVisible: []`; `infoDomainNames` now contains `scout_field` and `manage_consultation` and no alias. Alias dispatch and phase transitions still pass (`get_field_weather` → `ok`, `request_consultation` → `VALIDATION_ERROR` on missing fields, `manage_consultation` OK in M/A/E).

```
bun prompt_results/agent-extra-readiness/information/registry-visibility-farmer/probes/probe-registry-visibility.seed1.ts
bun prompt_results/agent-extra-readiness/information/registry-visibility-farmer/probes/probe-decision-effect.seed1.ts
→ both exit 0; normal-phase discovery still matches session discovery
   (`availableSetEqualsSession: true` in M/A/E), both tools return real ok
   envelopes, and the reflection gate remains consistent (network OK, scout
   PHASE_NOT_ALLOWED).
```

```
bunx biome check src/farmbench/tools/registry.ts tests/unit/tools/tool-name-surface.test.ts
→ exit 0; 0 errors, 1 pre-existing info (lint/complexity/noUselessTernary at registry.ts:1134)
```

```
lat check
→ exit 1 due to 259 pre-existing repo-wide errors; none reference the edited
  lines. Only pre-existing `lat.md/tool-domains.md:7` (validationSchemaFor) is
  reported for that file; edited lines 15–17 are clean.
```

### Pre-existing unrelated observation

While sanity-checking a neighbouring provider test, `bun test tests/unit/providers/session-schema-parity.test.ts` failed in `compareToolSchemaParity` with `TypeError: Canonical JSON does not allow symbol keys` because four tool input schemas carry `Symbol(TypeBox.Kind)` property symbols (`repair_machine`, `recalibrate_sensor`, `buy_livestock`, `get_livestock_guide`). This is outside the registry-visibility findings and not caused by the edits above; no change was made to those schemas.

### Files modified by implementation

- `src/farmbench/tools/registry.ts`
- `tests/unit/tools/tool-name-surface.test.ts`
- `lat.md/tool-domains.md`
- `prompt_results/agent-extra-readiness/information/registry-visibility-farmer/README.md`
- `prompt_results/agent-extra-readiness/information/registry-visibility-farmer/findings-and-fixes.md`
- `prompt_results/agent-extra-readiness/information/registry-visibility-farmer/verification.md`
- `prompt_results/agent-extra-readiness/information/registry-visibility-farmer/probes/probe-night-gating.seed1.fixed.out`
- `prompt_results/agent-extra-readiness/information/registry-visibility-farmer/probes/probe-alias-and-phase.seed1.fixed.out`
