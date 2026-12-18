# Stage 1 — Exposed (identity and catalog)

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits
every handler action, argument, alias and required alternative; no placeholder or shadow registration.
For this entity: verify `COUNTERPARTY.regulator` exists as a real reputation key, is persisted, and
is discoverable as a counterparty id.

## Evidence matrix

| Check | Evidence (exact symbol / line) | Class |
|---|---|---|
| Regulator counterparty key | `src/farmbench/engine/reputation.ts#COUNTERPARTY` (`regulator: 'regulator'`, line 35) | source-verified |
| Key pre-seeded at opening | `src/farmbench/engine/scenario.ts#buildStartingState` → `createReputationState([...Object.values(COUNTERPARTY), ...])` (lines 811–815) | source-verified |
| Default record shape | `reputation.ts#defaultCounterpartyReputation` (124–133): score 50, defaults 0, violations 0, `lastReason: 'no history'` | source-verified |
| `DEFAULT_REPUTATION_SCORE = 50` | `reputation.ts:65` | source-verified |
| Reputation graph type | `src/farmbench/engine/state/community-state.ts#ReputationState` (47–49): `counterparties: Record<string, CounterpartyReputationState>` | source-verified |
| No regulator row in neighbour/landlord catalogs | `src/farmbench/catalog/data/community/neighbours.json` (5 neighbours: farm/orchard/apiary/water_body/town), `landlords.json` (`landlord-hansen` only) | source-verified |
| Discovery tool registered once | `src/farmbench/tools/registry/community.ts#communityToolEntries` → `get_reputation` at order 83, domain `community`, action `get_reputation`, phase `'*'` (423–428) | source-verified |
| Provider-visible / no placeholder | `src/farmbench/tools/registry.ts#providerVisibleTools` (968–970), `#isAgentAdmitted` (962–964), `#PLACEHOLDER_TOOL_NAMES` (1136–1140), `#TOOL_BY_NAME` duplicate throw (907–917) | source-verified |
| Exported schema admits `counterparty_id` | `community.ts#get_reputation` reads `counterpartyId`/`counterparty_id`/`id` (431–436); `registry.ts#fallbackInputSchema` (435–465), `#canonicalArgKeys` (294–301) | source-verified |
| Read-only classification | `registry.ts#isReadTool` (330–335) matches `get_reputation`; observation registry exposes phase `'*'` reads | source-verified |
| Committed provider schema | `docs/reference/tools/compliance.json` (`file_report.inputSchema` includes `report_type`) | committed-artifact |

## Complete trace

- **Public tool/action + schema:** `get_reputation(counterpartyId | counterparty_id | id?)`, generated
  closed schema (provider surface includes the snake alias; dispatch expands aliases via
  `registry.ts#aliasExpandedSchema` at 416–432 and `registry-types.ts#TOOL_ARG_ALIASES` at 270).
  Regulator compliance filing tool is `file_report` (compliance domain, `M/A/E`, order 34,
  `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` 479–693).
- **Registration and availability predicate:** single `TOOL_REGISTRY` assembled from ordered
  domain arrays (`registry.ts#orderedTools` 133–213). `availableToolsForState` (1054–1088)
  applies phase, `available`/`prerequisite`, external-labor and livestock gates; neither
  `get_reputation` nor `file_report` carries a restricting predicate, so both are available in
  `M/A/E` (`get_reputation` in every phase).
- **Handler:** `community.ts#get_reputation.invoke` (429–484) — with an id it returns the persisted
  record plus a state-derived band; with no id it returns `reputationReport(state)` plus
  `communityReport(state)` and `buyerStaffView`. `reputationReport` (reputation.ts:461–490)
  enumerates all seeded keys, including `regulator`.
- **Engine mutation:** none on this read path. The persisted reputation record is created once
  in `buildStartingState` via `createReputationState` (scenario.ts:811–815); all later writes go
  through `reputation.ts#adjustReputation` (196–249).
- **Scheduler/Night caller:** not applicable to exposure; Night writers are traced in 03/06.
- **Persisted state and invariants:** `state.reputation.counterparties['regulator']`; validated
  by `src/farmbench/engine/state/invariants-community.ts#assertReputation` (200–232), invoked by
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (194) on each tick
  (`src/farmbench/engine/tick.ts#runTick` 116–118).
- **Observation/alert:** `src/farmbench/engine/observe-views.ts` imports `regulatorStandingView`
  (420) and publishes `regulatorStanding: regulatorStandingView(state)` (6055); `observe.ts`
  declares the field (2867–2874) and spreads it (4584–4586).
- **Ledger/NAV settlement:** none for a reputation key; `scoring.ts#scoreFarmRun` does not carry a
  regulator NAV bucket (it prices neighbour standing at 629–650 and landlord standing at 655–659
  from `getReputationScore`, reputation.ts import at 39–43).
- **Exact source symbols:** `COUNTERPARTY.regulator`, `createReputationState`, `get_reputation`,
  `reputationReport`, `assertReputation`, `providerVisibleTools`.

## Assessment

**Pass.** The regulator is a real, persisted counterparty key (`COUNTERPARTY.regulator`), not a
hard-coded display name. It is not a neighbour or landlord catalog row; that is consistent with
the prompt's "catalog record **or** reputation key" alternative, and the reputation key is the
one the violation/inspection writers use. There is one `get_reputation` registration and no
placeholder/shadow copy. Residual: no named regulator contact row (REG-06, Low).

## Resolved since prior audit

- Prior REG-A1 ("regulator has no named counterparty contact") is re-confirmed as a **documentation/
  catalog gap only**, not a loop blocker; carried forward as REG-06 (Low). The abstract key itself
  is fully persisted and discoverable.
