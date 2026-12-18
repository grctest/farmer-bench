# Verification

## What was verified

This re-run is a **current-source audit**. Every material claim in the seven stage documents and the findings file is labelled **source-verified** unless explicitly marked **historical** (the prompt notes and the prior frontend report) or **committed-artifact** (dated reference artifacts, used only as context, never as proof of current behavior). No claim is labelled **runtime-probed**.

- Design docs read: all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not read. The three implementation-map docs (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`) were treated as maps and every referenced wildlife symbol was re-read in source.
- Source entry points followed: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeToolCore` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
- Callers of each named helper were searched (e.g. `wildlifeFieldFactor` has one production caller in `agronomy.ts:1742` plus the status read; `wildlifeCropDamageComplaint` has the Night caller in `community.ts:1346`; `wildlifeAlerts` has the observation fan-in at `observe-views.ts:5041`).

## Prompt section 4 checklist

| Required check | Result | Evidence |
|---|---|---|
| `wildlifeToolEntries` vs `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `TOOL_ARG_KEYS_BY_NAME`, `fallbackArgKeysFor`, `normalizeToolArgKeys`, `validateToolArgs`, `invokeTool` | Parity confirmed; one registration; `TOOL_BY_NAME` throws on duplicates | `registry/wildlife.ts`; `registry.ts:155, 844–905, 908–917, 968, 1157`; `input-schema-fallbacks.ts:104–117, 1401`; `registry-types.ts:270, 354`; `tool-validation.ts:252`; `dispatcher.ts:1361–1362` |
| Exact phases, `fieldId`/`field_id`, `controlId`/`control_id`, read-only status, duplicate registrations | All present; status is `readOnly: true` phase `'*'`; aliases admitted and normalized | `registry/wildlife.ts:28–37, 131–190`; `registry-types.ts:276` |
| Engine wildlife profiles/controls/pressure/observation/record/install/efficacy/field factor; isolated `wildlife` stream; seasonal windows, noise, caps, unique ids | Present and live | `engine/wildlife.ts:32–131, 202–229, 232–269, 272–291, 410–429, 504–530, 661–826`; `core/rng.ts:73` |
| `fieldPestQuality`/`createAgronomySystem` call `wildlifeFieldFactor`; factor exactly 1 with absent seam; scouting/install does not invent hidden damage | Confirmed; factor is `1 - non-negative damage`, never >1; scouting *activates* a pre-existing seeded draw rather than inventing a new one (the activation itself is finding M-62-1) | `agronomy.ts:1742, 1691–1755, 2033`; `wildlife.ts:510–529` |
| Discovery and complaints: observed pressure, alerts, complaint kind, `recordNeighbourComplaint`, `applyCommunityComplaintEvents`, `buildObservation`, freshness and enabling tools | Present and live; alert-enabling tools registered and validated | `wildlife.ts:551–638, 829–880`; `community.ts:123–130, 1335–1360, 1530–1579, 1733`; `observe-alerts.ts:3931–3969`; `observe-views.ts:5041` |
| Settlement and durability: `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`, `assertExpansionState`; cash/ledger agreement; caps; next-tick/year persistence; repeat cycles | Confirmed; one balanced posting per scout/install; invariants hub calls the expansion delegate | `ledger.ts:150`; `scoring.ts:1291`; `invariants.ts:127, 148`; `invariants-extra.ts:566–595`; `dispatcher.ts:1618–1625` |
| Result codes registered | `NO_WILDLIFE_OBSERVATION`, `BELOW_ECONOMIC_THRESHOLD`, `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT` all present | `tool-codes.ts:201, 214, 282, 428, 443, 530` |
| Current owner used for split/moved symbols | Yes — status/registry handlers read from `tools/registry/wildlife.ts`; engine math from `engine/wildlife.ts`; complaints from `engine/community.ts`; observation from `engine/observe*.ts` | throughout |

## What was deliberately not verified

- **No tests or test commands** were run (`bun test`, check chains, CI), per the operator's explicit prohibition.
- **No fixed-seed public-dispatcher probe** was run. Operator authorization for a probe was not given, so runtime behavior was not re-probed. Source arithmetic may establish an impossibility (e.g. scouting activating damage, no default install without scouting) but cannot prove that a dispatcher path succeeds.
- **No live model provider / LLM API** was invoked.
- **No source, test, catalog, config or `lat.md/` file was modified.** Only the report Markdown files under `prompt_results/agent-readiness-v6/vertebrate-pest-farmer/` were written.
- Committed artifacts (for example `docs/reference/scripted-year-baseline.json`) are dated evidence and were not treated as proof that today's source behaves identically.

## Reproducibility of this verification

| Item | Value |
|---|---|
| Seed used | None (no run executed). `--seed 1` is the prompt's example only. |
| Ruleset | `standard` as defined by current `createStandardSystems` / `CANONICAL_SYSTEM_ORDER` |
| Opening scenario | Default `buildStartingState`; no `field.wildlife` seam at opening (only the two tool handlers create it) |
| Horizon | 365 days / 4 phases / 1,460 ticks; no runtime traversal performed |
| Evidence classes produced | source-verified (primary), historical (prior-report leads), committed-artifact (context only), runtime-probed (none) |

## Confidence and limits

- Confidence is high for **existence/wiring** claims (symbol and caller presence, schema/registration parity, invariant presence).
- Confidence is limited to **source-implication** for behavioral claims: no terminal NAV, profit, damage magnitude or timing was measured. Economic viability is reported as **Not verifiable**, with a source-implied inequality (stage 7), not a measured result.
- The audit does not assert that a full 365-day persona run reaches terminal state without harness faults; that would require the prohibited runtime probe.
