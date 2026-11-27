# Verification — `lawyer` individual-entity audit

## Method

1. Read prompt `plan-prompt/contractors-14-lawyer.md` in full.
2. Read current implementation-map docs and design docs under `lat.md/` (excluding `tests/**` and `.cache/**`) plus root `README.md` and `CHANGELOG.md`. Semantic `lat search` was unavailable (no API key); `lat locate`/direct reads were used.
3. Formed findings **source-first** from current `src/` before consulting any prior audit. Sibling audit folders were read only for document format after analysis; no status, ID or probe was taken from them.
4. Traced the full chain from `TOOL_REGISTRY` through dispatcher to engine, Night, observation, ledger/scoring and invariants; searched for callers of every named helper.
5. Ran **no** `bun test`, no full check chain, no dispatcher probe and no live provider. Runtime behavior is explicitly **not re-probed**.

## Evidence labels

- **source-verified** — direct read of current `src/`, including the committed `src/farmbench/tools/input-schema-fallbacks.json` which is imported at runtime by `input-schema-fallbacks.ts:8,14-16`.
- **committed-artifact** — `README.md`, `CHANGELOG.md`, `lat.md/*.md` and their dated claims; not proof of today's behavior.
- **historical** — prior audit folders; only format consulted.
- **runtime-probed** — none.

## Scope guardrails honored

Focused only on the `lawyer` specialist and its direct dependencies (consultation seam, fee ledger/Nav, reply Night, observation). The full contract/legal code, other specialists, lender credit mechanics and farm operations were examined only where a lawyer engagement touches them (finding that no such touch exists). No source, test, catalog, config or `lat.md/` file was modified. No sibling folder was written to.

## Full trace inventory (source-verified)

| Link | Symbol / file:line | Result |
|---|---|---|
| Registry assembly | `TOOL_REGISTRY` `src/farmbench/tools/registry.ts:380-429`; `consultationToolEntries` spread at `130` | one `manage_consultation` entry, order 92.6 |
| Duplicate guard | `TOOL_BY_NAME` `registry.ts:432-441` | throws on duplicate name |
| Provider visibility | `providerVisibleTools` `registry.ts:520-522`; `PLACEHOLDER_TOOL_NAMES` `565-569` | visible; not placeholder |
| Schema export | `exportToolSchemas` `registry.ts:586-645` | closed schema from `fallbackArgKeysFor` (`input-schema-fallbacks.ts:574-590`); key set in `input-schema-fallbacks.json` includes all request args/aliases |
| Availability | `availableToolsForState` `registry.ts:498-517`; `isToolAvailableInPhase` | M/A/E, no hidden gate |
| Enabling-tool install | `installRegisteredToolNames(providerVisibleTools())` `registry.ts:444` | registered once |
| Dispatch validation | `validateToolArgs` `runner/tool-validation.ts:39-71` | broad domain schema; aliases admitted |
| Normalization | `normalizeToolArgKeys` `tools/registry-types.ts:276-317`; `TOOL_ARG_ALIASES` `206-269` | snake ids mirrored; consultation-specific aliases handled by `stringArgAny` `183-194` |
| Idempotency | `idempotencyKey` `runner/dispatcher.ts:775-793`; `invokeTool` `798-820` | dedups within round/day/callId only |
| Invoke | `invokeToolCore` `runner/dispatcher.ts:881+`; handler call at `1385-1389` | reaches real handler |
| Handler | `tools/registry/consultation.ts:27-87` | `request`/`status` switch |
| Engine mutation | `requestConsultation` `engine/consultation.ts:183-275` | record + one ledger posting |
| Night caller | `advanceConsultationNight` `engine/consultation.ts:282-345`, called `finance-system.ts:139` (phase gate `94-98`) | resolves reply on Night only |
| Observation | `consultationAlerts` `engine/consultation.ts:348-369`, folded `observe-views.ts:49,2147`; `status` `tools/registry/consultation.ts:64-83` | notices + status disclosure |
| Ledger | `postLedgerEntry` / `accountBalanceCents` `engine/ledger.ts:132-211`; `professional_fees` `112` | 30,000¢ debit; cash recomputed |
| Scoring | `computeNav` cash bucket `engine/scoring.ts:508,635`; `scoreFarmRun` `827-835` | NAV reduced 30,000 |
| Invariants | `assertConsultationState` `state/invariants-extra.ts:1006-1044`; hub `state/invariants.ts:89,133`; `runTick` `tick.ts:80-105` | caps, IDs, cash==ledger hold each tick |
| Intended outcome gates (expected by prompt) | `COUNTERPARTY` `reputation.ts:18-28`; `counterpartyKind` `negotiation.ts:224`; `lienSaleGuard` `lender.ts:562-570`; sole advice consumer `field-work-resistance.ts:127-154` (agronomist/crop only) | **no lawyer consumer** → `LAW-01` |

## Claim-to-evidence classification

| Claim | Class |
|---|---|
| Lawyer identity (30,000¢ / 6-day / 0.84 / 0.03 / no-conflict / `contract`) | source-verified (`consultation.ts:49-56,106`) |
| One provider-visible tool with closed schema admitting all args | source-verified (`registry.ts`, `input-schema-fallbacks.json`) |
| Fee posts once; cash/NAV reduced 30,000 | source-verified (`consultation.ts:246-272`, `ledger.ts`, `scoring.ts:508`) |
| Reply resolves on Night at day 6; no backdating | source-verified (`finance-system.ts:139`, `consultation.ts:289-297`, `info-state.ts:196-205`) |
| Consultation observable and invariant-checked | source-verified (`observe-views.ts:2147`, `invariants-extra.ts:1006-1044`) |
| Advice never changes a contract/dispute/negotiation/lien outcome | source-verified (exhaustive reader search, stage 2/7) |
| Fee/lag/quality not published pre-booking | source-verified (`tools/registry/consultation.ts:69`) |
| No cancel/refund/failure path; no freshness | source-verified (file scope of `consultation.ts`) |
| Profitability of any seed / 365-day terminal completion | **not verifiable** — no probe run |

## Limitations

- No runtime probe was authorized, so no dispatcher success, 365-day completion, or seed profitability is claimed. Source arithmetic proves the fee is a pure 30,000¢ debit with no benefit path (`LAW-01`), but does not prove a model would book it.
- `input-schema-fallbacks.json` is a committed artifact and is imported by live source; it was treated as source-verified for schema claims, not merely historical.
- `lat search` returned no results (no LLM key); `lat locate` and direct reads were used instead.
- Overall verdict **Partially functional**; technical **Partially functional**; economic **Not functional** (source-proven pure cost).
