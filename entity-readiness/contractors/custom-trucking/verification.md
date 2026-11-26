# Verification record — custom trucking audit

## Method

1. Read the full prompt `plan-prompt/contractors-06-custom-trucking.md`.
2. Read all non-test design docs under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`, treating `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the current map. `plans/` and `deferred/` were not used for status.
3. Re-derived reality **source-first** from `src/`: registry assembly, schemas, availability predicates, dispatcher validation/normalization/idempotency, handlers, engine helpers, Night callers, observation, ledger/scoring and invariants. Searched for callers of every named helper. Only after findings were formed was the sibling `custom-hauling` audit read to check ID/probe conventions; no prior audit establishes current status here.
4. Applied all seven gates to each of the 12 section-3 stages.

## What was NOT run

- No dispatcher probe (not authorized) → **runtime not re-probed**; no runtime success or failure is claimed.
- No `bun test`, no full `check` chain, no live provider, no catalog regeneration, no source/test/config/`lat.md/` modification.
- The fixed persona frame is recorded as: seed not probed (helpers use `context.seed`, fallback `'farmbench'`), `standard` ruleset (default), default opening scenario, 365-day / 1460-tick horizon. Source-derived arithmetic is reported as **source-verified**; committed artifacts (`README.md`, `CHANGELOG.md`, prior audits) are dated evidence only.

## Claim labels used

| Label | Meaning in this audit |
|---|---|
| source-verified | Directly read in current `src/` with file:line evidence; arithmetic derived from published constants. |
| committed-artifact | A checked-in document/artifact (`README.md`, `CHANGELOG.md`, `lat.md/`, prior audit). Not proof of today's runtime. |
| runtime-probed | None. No dispatcher run was authorized. |
| historical | Prior-audit IDs/probes (e.g. CH-xx in sibling `custom-hauling`) used only as cross-references. |

## Key source verifications

| Chain node | Verified at |
|---|---|
| `TOOL_REGISTRY` / uniqueness / provider visibility / schema export | `src/farmbench/tools/registry.ts:380`, `:432–441`, `:520–522`, `:586–645` |
| `availableToolsForState` + external-labor gate | `registry.ts:498–517` (`:510–512`); `src/farmbench/tools/tool-codes.ts:95–100`; `src/farmbench/runner/dispatcher.ts:966–979` |
| `validateToolArgs` / `normalizeToolArgKeys` / handler invoke | `runner/tool-validation.ts:39–71`; `tools/registry-types.ts:276`; `runner/dispatcher.ts:1169–1179`, `:1385–1389` |
| `invokeTool` idempotency / round budgets | `runner/dispatcher.ts:798–820`, `:881–903` |
| Handler entry points | `tools/registry/machinery.ts:894–1425` (hire), `:1437–1503` (cancel), `:190–238` (status), `:851–883` (market) |
| Capacity / rate / booking math | `engine/contractor-capacity.ts:26–107`, `:115–158`, `:177–188`, `:265–318`, `:327–400`; `engine/commercial-helpers.ts:8–18` |
| Night settlement caller | `engine/labor-system.ts:553–614`; `engine/coop-system.ts:402–515`; `engine/tick.ts:26–43`, `:80–106` |
| Observation | `engine/observe.ts:1504–1513`, `:1700–1769`; `engine/observe-views.ts:2372–2384` |
| Ledger / NAV | `engine/ledger.ts:132–191`, `:389–407`, `:90`; `engine/scoring.ts:635`, `:813`, `:1015–1029` |
| Invariants | `engine/state/invariants.ts:103`, `:831–832`, `:942–959`; `engine/state/invariants-community.ts:59–89` |

## Gate summary (whole entity)

| Gate | Result |
|---|---|
| Exposed | Pass with schema drift (CT-13, CT-14); discovery gap (CT-09) |
| Reachable | Pass (phase, cash, field, external-labor gates present); dispatch-phase gap (CT-11) |
| Executed | Partial — core loop live; fractional acres cause a Night fault (CT-01); shadow path (CT-02) |
| Effective | Partial — recorded-only purity violated by machine/fuel charge (CT-05); rate unit misleading (CT-03) |
| Observable + recoverable | Fail — no trucking-specific disclosure or next-tool hint (CT-06) |
| Settled + durable | Partial — posting once, but pending liability off NAV (CT-10) and no persisted recorded-only marker (CT-12) |
| Repeatable + economical | Technical repeatability source-plausible; economic viability **not verifiable** without a fixed-seed run |

## Verdicts and counts

- Overall: **Partially functional**.
- Technical support: **Partially functional**.
- Economic result: **Not verifiable** (source-only defects noted).
- Findings: Critical 1 (CT-01), High 5 (CT-02…CT-06), Medium 6 (CT-07…CT-12), Low 5 (CT-13…CT-17).

## Repository hygiene

- Only files written: `entity-readiness/contractors/custom-trucking/README.md`, twelve `stage-N-*.md` files, `findings-and-fixes.md`, `verification.md`.
- No sibling folder was modified; no source, test, catalog, configuration or `lat.md/` file was changed.
- `lat check` was invoked through the provided tool and returned `Check failed` with no diagnostics; the `lat` CLI is not available on PATH for a detailed run. This audit added no files under `lat.md/` and changed no source symbol or `@lat:` reference, so its deliverables cannot have introduced the failure; no remediation was attempted because the task explicitly forbids modifying `lat.md/` or source.
