# 03 — Deficiency evidence

## Scope
Trace `manage_livestock action=set_mineral_deficiencies` and its `set_deficiencies` / `record_deficiencies` aliases; verify `deficiencyFlags` validation and determine whether caller-reported flags can create or clear economic/health effects without a state-backed diagnosis.

## Evidence matrix

| Sub-check | Public tool / exact schema | Registration & availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Action exposure / aliases | `manage_livestock action` = `set_mineral_deficiencies`, `set_deficiencies`, `record_deficiencies`, `assess_mineral_status` all map to `deficienciesFollowup`. Schema admits `deficiency_flags` → normalized `deficiencyFlags` (array of strings) and ignores `flags`/`deficiencies` (present in some payloads via handler fallbacks) | One `manage_livestock` entry; `FOLLOWUP_ACTION_HANDLERS` | `deficienciesFollowup` | — | — | — | — | — | `registry-livestock-followups.ts:898`, `:1616` | source-verified |
| Caller flags cannot set state | Handler reads `deficiencyFlags` / `flags` / `deficiencies` only to report them in `ignoredArgs`; it calls `deriveMineralDeficiencies(herd)` and stores **that** result | Handler | `deficienciesFollowup`, `deriveMineralDeficiencies`, `setMineralDeficiencies` | `herd.minerals.deficiencyFlags` overwritten with state-derived set | Night tick uses the persisted flags for health/mortality | Flags ≤16 non-empty strings (`assertHerdDepth`); no economic field written from caller input | Returns `source:'state-derived'`, `ignoredArgs:['deficiencyFlags']` when supplied | None | `livestock-nutrition.ts#deriveMineralDeficiencies` (288), `#setMineralDeficiencies` (272) | source-verified |
| Derived sources | `deriveMineralDeficiencies` raises: `'minerals low'` when `head > 0 && inventoryKg < 2×dailyNeed`; `'low condition'` when `conditionScore < 2.5`; `'poor health'` when `healthPct < 60` | Engine | `deriveMineralDeficiencies` | — | — | — | — | — | same | source-verified |
| Economic/health consumption of flags | `deficiencySeverity(flags)` (ignores `'minerals low'`) feeds `dailyMortality` (+0.006 per severity point and `'mineral deficiency'` cause) and the Night health hit (−1.5 × severity) in `herdSufficiency`; `conditionDrift` also accepts `deficiencySeverity` | Engine | `deficiencySeverity`, `dailyMortality`, `conditionDrift`, `herdSufficiency` | — | `livestock-tick-helpers.ts:300` (`deficiencySeverity(herd.minerals?.deficiencyFlags)`) | Flags are persisted state; caller cannot inject them | — | Mortality write-down through `settleMortality` | `livestock-reserves.ts#dailyMortality` (194), `#conditionDrift` (136) | source-verified |
| Prior lead re-check | Prior "caller-forged deficiency flags" finding is **refuted** by the current source: caller lists are echoed, not stored | — | — | — | — | — | — | — | `deficienciesFollowup` | source-verified |
| `assess_mineral_status` as a `manage_livestock` alias | Same followup as above; it *overwrites* flags with derived ones rather than acting as a pure read. (The dedicated read-only `assess_mineral_status` tool is the safe read; F-01 note) | `FOLLOWUP_ACTION_HANDLERS` | `deficienciesFollowup` | Writes `deficiencyFlags` from state | — | — | — | — | `registry-livestock-followups.ts:1619` | source-verified |

## Trace

- **Exposed**: yes, four aliases on the existing `manage_livestock` entry; the dedicated read-only `assess_mineral_status` tool also exists.
- **Reachable**: requires a herd (the action runs after `has a herd`).
- **Executed**: the handler derives flags from persisted cover/condition/health; caller-supplied labels are invisible to settlement and echoed in `ignoredArgs`.
- **Effective**: derived flags feed health, condition and mortality through `deficiencySeverity`.
- **Observable / recoverable**: flags are published by `mineralStatus`, `get_herd_status`, `get_welfare_report` (`mineralBalance`) and observation alerts (`mineral:deficiency:<herd>` points at `supplement_minerals`).
- **Settled/durable**: flags live on `herd.minerals` and survive tick/phase boundaries; bounded to 16 entries.
- **Repeatable**: re-deriving updates flags deterministically from state.

## Stage result

- **Functional (source-verified)**: deficiency flags are state-derived and cannot be forged to create or clear economic/health effects. The earlier "caller-forged" finding is closed.
- Runtime behaviour: **not re-probed**.

