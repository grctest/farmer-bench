# Verification record — baler and hay equipment audit

## Method and constraints

- Worked only inside `/workspace/farmer-bench`. Output confined to `entity-readiness/equipment/baler-hay-equipment/`; no sibling audit folder was read or modified for status.
- Prompt §1 read set: all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Semantic `lat_search` and CLI `lat locate` were unavailable/empty, so `lat.md` was read directly as permitted by §2.
- Source-first: all findings were derived from current `src/` before any prior audit was consulted. Prior audits were not used to establish status. `plans/` and `deferred/` were not used for status.
- No `bun test`, no full `check` chain, no live model provider, and **no dispatcher probes** (not authorized). Runtime behavior is **not re-probed**; no runtime success is claimed anywhere.
- No source, test, catalog, config, or `lat.md/` file was modified. Only the four requested deliverable types were written here.

## Persona parameters recorded

| Parameter | Value | Evidence use |
|---|---|---|
| Seed | 1 (selected) | No dispatcher probe executed; no seed-1 result asserted |
| Ruleset | `standard` (default) | Source predicates read under standard ruleset; `realism_v1`-only seams marked as such |
| Opening scenario | canonical (`CANONICAL_OPENING_ID`) | Starting fleet contains no baler; acquisition is required |
| Horizon | 365 days / four phases / 1,460 ticks | Source-derived phase/horizon reasoning only |

## Evidence labels used

- **[source-verified]** — current `src/farmbench/**` symbol read directly; file:line cited in every stage doc.
- **[committed-artifact]** — prompt §1–5 intent, `lat.md/*.md`, `README.md`, `CHANGELOG.md`, published reference baseline; dated evidence, not proof of today's runtime.
- **[runtime-probed]** — none. No such claim appears in this audit.
- **not re-probed** — every runtime/dispatcher-dependent conclusion.

## Gates applied (§3)

All seven gates were applied to each of the 12 stages: Exposed, Reachable, Executed, Effective, Observable+recoverable, Settled+durable, Repeatable+economical. A helper, constant, state field or notice with no live caller was **not** counted as a loop. Specific unwired seams reported as such: `forageCutWindow` (BALER-011), `storageCapacityAvailable` for bales (BALER-010), lease expiry fields (BALER-007), baler calibration (BALER-009), combustion (BALER-003).

## Trace coverage

Each stage doc records: public tool/action + schema source, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, exact source symbols with file:line, and evidence class. Cross-cutting path verified: `TOOL_REGISTRY` (`tools/registry.ts:380-441`) → `providerVisibleTools`/`exportToolSchemas` (`:520-522,586-...`) → `availableToolsForState` (`:498-517`) → dispatcher validation/normalization (`runner/tool-validation.ts`, `tools/registry-types.ts#normalizeToolArgKeys`) → `invokeTool` (`runner/dispatcher.ts:798-867`) → handler → engine mutation → `runTick`/Night systems (`engine/tick.ts:26-43`) → `buildObservation` → `postLedgerEntry`/`scoreFarmRun` → `assertStateInvariants`.

Checked specifically: duplicate registrations (none; uniqueness asserted at `registry.ts:432-441`), dispatch idempotency (`dispatcher.ts:774-867`), schema parity gaps (BALER-016), caller-controlled economics (BALER-004/005/008), units and integers (litres/cents/kg guards in handlers), ID uniqueness (`invariants.ts:795,807`), phase/horizon boundaries (`clock.ts`/`calendar.ts`), and tick persistence (`runTick` invariant check).

## Deliverables

- `README.md` — index and bottom line.
- `stage-01-identity-catalog-acquisition.md` … `stage-12-profit-invariants-repeatability.md` — one document per §3 stage, each with evidence matrix, full trace, gate table and stage verdict.
- `findings-and-fixes.md` — 19 ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — this record.

## Bottom line

Overall **Partially functional** (source-verified wiring, no runtime probe). Technical support **Partially functional**. Economic viability **Not verifiable** — no authorized fixed-seed run, and the committed scripted-year reference does not buy or operate the baler. Counts: Critical 3, High 5, Medium 7, Low 4.
