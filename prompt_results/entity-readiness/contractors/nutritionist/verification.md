# Verification record — nutritionist specialist audit

## Provenance and run frame

| Item | Value |
|---|---|
| Audit date | 2026-11-25 |
| Seed recorded for any evidence | `42` |
| Ruleset | `standard` |
| Opening scenario | default `createRun` opening state (no `extendedSystems.consultations` seam) |
| Horizon | 365 days / four phases per day (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, via `lat.md/simulation.md:11`, committed-artifact) |
| Dispatcher probe | **Not run** — no operator authorization. Runtime status: `not re-probed`. |
| Tests / full check chain / live providers | Not run, per prompt. |
| Prior audits | Not consulted for status. `lat.md/agent-readiness*`, `code-quality*`, sales/environmental folders excluded from reasoning; only current map docs read as committed-artifact intent. `plans/` and `deferred/` not used. |
| Source modifications | None. Deliverables written only to `entity-readiness/contractors/nutritionist/`. |

## Evidence classes used

- `source-verified` — direct read of current `src/farmbench/**` (all findings).
- `committed-artifact` — current design docs (`lat.md/*.md`, root `README.md`, `CHANGELOG.md`) as intent; never used to assert today's runtime behavior.
- `runtime-probed` — none.
- `historical` — none used.

## Trace spine (registry → settlement), all `source-verified`

1. `src/farmbench/tools/registry/consultation.ts:17-89` `consultationToolEntries` — one `manage_consultation` entry, domain `observe`, phase `M/A/E`, actions `request`/`status`.
2. `src/farmbench/tools/registry.ts:113-130` single spread → `:380-441` `TOOL_REGISTRY` + `TOOL_BY_NAME` uniqueness; `:520-522` `providerVisibleTools`; `:586-645` `exportToolSchemas`; `:198-209` `DRY_RUN_DOMAINS` (no `dry_run` for `observe`).
3. Schema: `src/farmbench/tools/input-schema-fallbacks.json` → `tools.manage_consultation = ['action','specialistId','specialist_id','topic','subject','brief','question']`; merged with `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:422-590`) into a closed generated schema (`registry.ts:243-256,392-413`). All handler aliases admitted; `validationInputSchema` is the broad observe-domain schema (`:411`), so dispatch validation accepts the same keys.
4. Availability: `registry.ts:498-517` `availableToolsForState`; `registry-types.ts:118-126` `isToolAvailableInPhase`; no `available`/`prerequisite`/`LIVESTOCK_ONLY_TOOLS` gate applies.
5. Dispatch: `runner/dispatcher.ts:881-887` `invokeToolCore`; `:1169-1179` `validateToolArgs` (`runner/tool-validation.ts:39-71`); `:1385-1389` `tool.invoke(state, normalizeToolArgKeys(args), context)` (`registry-types.ts:276-317`); `:774-820` content-addressed idempotency.
6. Handler: `tools/registry/consultation.ts:27-86` → `requestConsultation` or status read.
7. Engine: `engine/consultation.ts:183-275` `requestConsultation` (validations `:190-226`, dates `:227-242`, record `:233-245`, fee `:246-262`, state/cash `:263-274`); `:282-345` `advanceConsultationNight` (lag `:293-297`, draw `:300-306`, confidence `:307-315`, suggestion `:318-322`, notice `:331-344`); `:348-369` `consultationAlerts`.
8. Night caller: `engine/finance-system.ts:112-143` (consult at `:139`); `engine/systems.ts:136-154,206-215` (finance unconditional); `engine/tick.ts:80-105` `runTick` + invariants.
9. Persistence/invariants: `consultation.ts:143-148` optional seam; `:172-180` `withConsultations`; `engine/state/invariants-extra.ts:1006-1044` `assertConsultationState`; `engine/state/invariants.ts:133` hub call.
10. Observation: `observe-views.ts:2147` alerts spread; `:2212-2237` notices; `observe-alerts.ts:1495-1556` notice-enabling map (no `CONSULT_REPLY_READY`).
11. Settlement/scoring: `ledger.ts:112,132-191,194-211` (fee posting + cash sign); `scoring.ts:508,813,1302` (cash NAV bucket).
12. Safety/adjacent state: `livestock-nutrition.ts:74,257,500,612-633`; `tools/registry/w3-read-tools.ts:496-546`; `tools/livestock/registry-livestock-followups.ts:1099-1111,620-680`; `tools/registry/inputs.ts:480-549`; `tools/livestock/livestock.ts:17`. None calls or is called by the consultation path.
13. Reputation: `reputation.ts:18-28,61-69,84` — no consultation caller.

## Gate tally (§3)

| Gate | Nutritionist consult loop |
|---|---|
| Exposed | Pass — one entry, provider-visible, complete schema (name drift NUT-008). |
| Reachable | Pass — M/A/E from opening state, caps/brief/cash gates engine-side. |
| Executed | Pass — validation → handler → single posting → Night resolver with lag. |
| Effective | **Fail** — no production/risk/economic variable changes from the reply (NUT-001/003/004). |
| Observable and recoverable | Partial — status tool + passive notice exist; no enabling tool, hidden rich fields, unobtainable second opinion (NUT-002/005). |
| Settled and durable | Pass — one fee posting, no reply re-charge, invariants across tick/year. |
| Repeatable and economical | Partial — caps/cross-year state valid; no benefit path, late-horizon fee loss (NUT-006). |

## Verdict reconciliation

- **Overall: Partially functional** — four gates pass, one fails, two are partial.
- **Technical support: partially supported** — the paid-information state machine is live end to end; the entity-specific advice/effect loop is not.
- **Economic viability: not established and source-verified as a pure outflow** — 12000¢ debits `professional_fees` and credits `cash` once per consult; no consumer converts the reply into production, NAV gain, or avoided cost. No fixed-seed profitability claim is made.

## Explicit non-claims

- No claim that a dispatcher call, tool invocation, booking, Night resolution or ledger posting was executed in this audit.
- No claim that seed 1/2/3 reference profitability (README / `lat.md/agent-readiness.md`, committed-artifact) proves anything about the nutritionist.
- No claim that the committed scripted-year baseline exercises a nutritionist consultation.
- No claim that an unwired helper, constant or notice constitutes a working loop. `assessCopperRisk`, `mineralBalancingDose`, `mix_tmr` and ration physics are live in their own domains but are not nutritionist advice consumers.
