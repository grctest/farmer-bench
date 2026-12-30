# Verification

Re-derived source-first on 2026-12-28 for
`prompts/scenario-prompts/101-ecosystem-credit-stacking-farmer.md`.

## Fixed run parameters recorded for any future probe

| Parameter | Value |
|---|---|
| Seed | `ecosystem-credit-stacking-20261228` |
| Ruleset | `standard` difficulty, `full` observability (default run-modes) |
| Opening scenario | default `createRun` opening farm: 1 field `F-001` (40 ac), 10,000,000 starting cash, no ecosystem seam |
| Horizon | 365 days (year 0, days 1–365) |
| Runtime probe | **not run** — no operator authorization for a fixed-seed dispatcher probe |

Opening-state values were read from the engine constructor (`createRun`), not
from a dispatcher probe; they are `source-verified`, not `runtime-probed`.

## Evidence classes used

- `source-verified` — read from the current `src/` tree at the cited symbols.
- `committed-artifact` — tests/scenarios/JSON committed in the tree; used only
  as intent evidence, never as proof today's dispatcher still behaves that way.
- `runtime-probed` — none in this pass.
- `historical` — prior audit text only.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Callers (beyond declaration) |
|---|---|---|---|---|
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` | yes | yes | yes | `ecosystemEnrollmentRecord` |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid` | yes | yes | yes | `verifyEcosystemCredits`, `verifyEcosystemCreditsForYear`, `verifyEcosystemCreditsFromState` |
| `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsForYear` | yes | yes | yes | `verifyEcosystemCreditsFromState` |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents` | yes | yes | yes | settlement, NAV, clawback, `verifyEcosystemCredits` |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsNavCents` | yes | yes | yes | `scoring.ts#defaultEcosystemCreditsCents` |
| `src/farmbench/tools/registry/programs.ts#programsToolEntries` | yes | yes | yes | `registry.ts` ordered tool list |
| `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` | yes | yes | yes | `certifications.ts#certificationPracticeReady` (line 532) |
| `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | yes | yes | yes | `certifications.ts` spray-buffer check (line 409) |

## Tool registration and exported schema (exact)

Checked through `TOOL_REGISTRY`, `providerVisibleTools()` and
`exportToolSchemas()` (all `source-verified`):

| Tool | Domain | Action | Phase | Registry / visible entries | Canonical exported args that matter | Handler-read args |
|---|---|---|---|---|---|---|
| `get_ecosystem_markets` | `ecosystem_markets` | `get_status` | `*` (readOnly) | 1 / 1 | none | none |
| `enroll_ecosystem_market` | `ecosystem_markets` | `enroll` | `*` | 1 / 1 | `program_id`, `field_id`, `crop_id`, `practice`, `acres`, `logged_actions`, `recordId`, `measurementUncertaintyPct` | `programId`, `fieldId`, `cropId`, `practice`, `acres`, `recordId`, `measurementUncertaintyPct`, `loggedActions` |
| `verify_ecosystem_credits` | `ecosystem_markets` | `verify` | `*` | 1 / 1 | `recordId` (required), `field_id`, `loggedActions`, `practice` | `recordId`, `fieldId`, `loggedActions`, `practice` |
| `settle_ecosystem_credits` | `ecosystem_markets` | `settle` | `*` | 1 / 1 | `record_id` | `recordId`/`record_id` |
| `enroll_ecosystem_market_season` | `programs` | `enroll_ecosystem_market_season` | `M/A/E` | 1 / 1 | `programId`, `field_id`, `crop_id`, `practice`, `acres`, `recordId`, `measurementUncertaintyPct` | same |
| `cancel_ecosystem_enrollment` | `programs` | `cancel_ecosystem_enrollment` | `M/A/E` | 1 / 1 | `record_id`, `programId`, `reversal_pct` | `recordId`/`record_id`, `reversalPct` |

No ecosystem tool has an `available` predicate or a `prerequisite` domain, so
`availableToolsForState` admits them whenever the phase matches and the tool
is agent-admitted (`src/farmbench/tools/registry.ts:1092`). All six are
provider-visible exactly once (verified via `TOOL_REGISTRY` / `providerVisibleTools`).

## Dispatcher path (source-verified)

`invokeToolCore` (`runner/dispatcher.ts:1124`) → `normalizeToolArgKeys`
(`tools/registry-types.ts:354`) → `validateToolArgs`
(`runner/tool-validation.ts:252`, Ajv against `validationInputSchema`, closed
`additionalProperties:false`) → tool `invoke(state,args,context)`.

`enroll_ecosystem_market`, `enroll_ecosystem_market_season`,
`verify_ecosystem_credits`, `settle_ecosystem_credits` and
`cancel_ecosystem_enrollment` all carry a generated closed schema, so exported
arguments are normalized snake→camel by `TOOL_ARG_ALIASES` (`field_id`,
`crop_id`, `program_id`). Two exported canonical keys (`reversal_pct`,
`logged_actions`) are not in that alias table and are not read by the handlers
(see F6).

## Resolved / re-derived items from the implementation notes

| Note item | Current source result | Evidence |
|---|---|---|
| Annual enrollment skips duplicate/stacking guards | **Resolved** — `enroll_ecosystem_market` calls `ecosystemEnrollmentGuards` at `advanced-systems.ts:2186`; `enroll_ecosystem_market_season` calls it at `programs.ts:1591` | source-verified |
| `requiredActionsForPractice` fallback maps unknown practices to `['plant']` | **Resolved** — current function returns `[]` for unknown, keyword rules only for `spray`/`spray`/`ipm`/`harvest` (`ecosystem-markets.ts:309`) | source-verified |
| Live verify binds caller `fieldId`/`loggedActions`/`practice` to ops-log rows | **Resolved** — `verifyEcosystemCreditsFromState` calls `ecosystemEvidenceValid(evidence, record, state)` (`ecosystem-markets.ts:786`) | source-verified |
| `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` maps 3 practices to distinct action sets | **Partial** — practices are distinct and `nutrient_management` differs, but `cover_crop` and `habitat_strip` both map to `['plant']` (F8); one action cannot claim all three because `ecosystemEnrollmentGuards` blocks a second active field-year record | source-verified |
| Practice evidence is not year-bound | **Still open** at `ecosystemFieldPracticeEligible` (no year filter) and `corroboratedPracticeAction` (checks entry year, not work-order completion) — F1 | source-verified |
| Annual enrollment duplicate/stacking guards | **Resolved** (see above) | source-verified |
| `certificationHabitatWorkRecorded` / `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | Present; used by certification practice gate and spray buffer check; out of the credit loop scope | source-verified |

## lat.md references checked

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` | yes |
| `lat.md/marketing-channels.md#Ecosystem markets` | yes |
| `lat.md/compliance-trade.md#Finance, certification and program authority` | yes |
| `lat.md/enterprise-economics.md#Ancillary income` | yes |
| `lat.md/lat.md` | yes |

## Summary

- Source anchors checked: 8; missing: 0; zero-caller: 0.
- Public ecosystem tools registered: 6; each exposes exactly one registry entry.
- Runtime dispatcher probe: not performed (no authorization).
- Overall: source-verified wiring complete for all five stages; 5 Medium and 5 Low
  findings remain open. See [findings-and-fixes.md](findings-and-fixes.md).
