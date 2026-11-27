# Verification record — `field` Field worker audit

## Scope of verification

| Item | Status |
|---|---|
| Read all non-test `lat.md/*.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`) | Done |
| Read root `README.md` and `CHANGELOG.md` | Done |
| Current map used: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` | Done |
| `plans/`, `deferred/`, sibling audit folders used for status | No |
| Source-first: findings derived from `src/` before consulting prior audits | Yes — no prior audit folder was consulted |
| Dispatcher probes | Not authorized; none run |
| `bun test` / full check chain / live providers | Not run |
| Source modified | No |
| `lat.md/`, tests, catalogs, config modified | No |
| Sibling folders under `entity-readiness/workers/` touched | No |

## Evidence classes used

- **source-verified** — direct read of current `src/` at the file:line cited.
- **committed-artifact** — dated prose in `lat.md/`, `README.md`, `CHANGELOG.md`, or published reference figures. Dated evidence, not proof of today's runtime behavior.
- **historical** — prior-audit status statements in `lat.md/agent-readiness.md`. Preserved for context only, never used to establish current status.
- **runtime-probed** — **none**. No claim in any stage document depends on a dispatcher run, test run, or provider call.

Evidence context attached to committed artifacts used: `standard` ruleset, canonical opening scenario, 365-day / 4-phase horizon, published reference seeds 1–3 (`README.md:3-5`, `CHANGELOG.md:5-9`). No seed-specific field-worker result was re-probed.

## Trace-path verification

Each stage document carries: public tool/action + exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, exact source symbols with file:line, and evidence class. Cross-cutting path was re-derived once:

1. `TOOL_REGISTRY` — `src/farmbench/tools/registry.ts:380-429`; uniqueness asserted at `:431-441`; dry-run wrapping at `:384-388`.
2. `providerVisibleTools` / `exportToolSchemas` — `src/farmbench/tools/registry.ts:520-522`, `:586-598`.
3. `availableToolsForState` — `src/farmbench/tools/registry.ts:498-517`; phase index at `:452-468`.
4. `validateToolArgs` — `src/farmbench/runner/tool-validation.ts:39-71`; uses `validationInputSchema` then `inputSchema`; generated schemas are closed (`src/farmbench/tools/registry.ts:243-256`, `:221-240`).
5. `normalizeToolArgKeys` — `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`/`normalizeToolArgKeys` (committed-artifact `lat.md/tool-domains.md:37-41`); per-tool key inventory in `src/farmbench/tools/input-schema-fallbacks.json` confirms `assign_task`, `hire_worker`, `soil_test` expose their handler arguments.
6. `invokeTool` — `src/farmbench/runner/dispatcher.ts#invokeTool` (round budget, bankruptcy, validation, idempotency, transcript).
7. Handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants — specialized per stage; all engine functions named in the prompt §4 were located and read.

## Caller / wiring checks performed

| Check | Result |
|---|---|
| Live callers of `updateWorkerDay` | `src/farmbench/engine/labor-system.ts:715,736`; `src/farmbench/tools/registry/machinery-logistics.ts:128`; `src/farmbench/tools/registry/machinery-repair.ts:204` (source-verified) |
| Live callers of `settleWorkerPay` | `src/farmbench/engine/labor-system.ts:865` (source-verified) |
| Live callers of `workerAvailable` | `src/farmbench/engine/scheduler/index.ts:262`, `:1172` (source-verified) |
| Live callers of `rollInjury` | `src/farmbench/engine/labor-system.ts:779` (source-verified) |
| Live callers of `onboardingRampDaysRemaining` | `src/farmbench/engine/task-assignments.ts:788`; `src/farmbench/tools/registry/labor.ts:418` (source-verified) |
| Live callers of ramp multipliers | `src/farmbench/engine/task-assignments.ts:795-796` only (source-verified) |
| Duplicate tool registrations | None — asserted at registry construction (source-verified) |
| Schema parity / placeholder shadowing | No placeholder in the field-worker tool set; `providerVisibleTools` filters flags (source-verified) |
| Caller-controlled economics | Hire wage (FW-01) and market wage ignored (FW-05); other prices derived from catalog/state (source-verified) |
| Units / integers | Hours bounded (0,24] for chores, shift [0,12]; money `Math.round` to integer cents; soil-test day validation (source-verified) |
| ID uniqueness | Worker ids checked in handler; soil-test ids checked by `assertStateInvariants`; task/audit ids checked on append (source-verified) |
| Phase / horizon | Field-work tools `M/A/E` or `*`; night mutations rejected at dispatcher; 365-day calendar with business-day soil-test turnaround (source-verified) |
| Tick persistence | Ramp/soil-test/performance/injury derive from persisted fields with absolute `(yearIndex, day)` (source-verified) |

## Gate matrix summary

See `README.md` and the per-stage `Gate results` tables. Roll-up: Exposed PASS; Reachable PASS; Executed PARTIAL; Effective FAIL; Observable+recoverable PARTIAL; Settled+durable PASS; Repeatable+economical FAIL.

## Lat graph validation

- `lat check` was run at the end of the audit and returned `Check failed` with no diagnostic detail. This audit created only files under `entity-readiness/workers/field-worker/` and modified no `lat.md/`, source, test, catalog or configuration file, so the failure is pre-existing/concurrent-environment state rather than a change introduced here. Per the prompt's hard guardrails, no attempt was made to repair `lat.md/` to make the check pass.

## Limitations

- Source-derived arithmetic can prove the wage-band breach, the fatigue lockout and the missing ramp/capacity link, but cannot prove that a dispatcher run reaches a given state.
- No seed was executed in this audit. The published reference result (seed 3 profitable, seeds 1–2 unprofitable) is a committed artifact of a scripted regression driver, not field-worker profitability evidence.
- Stage verdicts therefore distinguish technical support from economic viability; the latter is **Not verifiable** here.
