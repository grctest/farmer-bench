# Stage 1 — Orientation (discover base acres, APH, deadlines, stacking, enabling tools)

**Stage verdict: Partially functional.** The four named reads are live, state-derived and phase-unrestricted, but the election deadline is published twice (ACR-02) and the acreage deadline's enabling tool is not expressible in its own schema (ACR-01).

Evidence basis: source-only; seed `1`, standard ruleset, canonical opening, 365-day horizon recorded for reference. No runtime probe (operator did not authorize a fixed-seed dispatcher probe).

## Evidence matrix

| Gate | Status | Evidence | Evidence class |
|---|---|---|---|
| Exposed | ✔ for the four reads; ✖ for the deadline's enabling tool | `get_fsa_payment` (`finance.ts:1825`, phase `*`), `get_programs` (`observe.ts:1304`, phase `*`), `get_upcoming_obligations` (`finance.ts:1131`, `readOnly: true`, hand-written schema admits `horizonDays`/`horizon_days`/`dry_run` at `:1138-1151`), `get_observation` (`observe.ts`, phase `*`). Exactly one registry entry each; `TOOL_BY_NAME` asserts uniqueness at construction (`registry.ts:908-917`). `file_acreage_report` is provider-visible but its schema omits the acreage keys (ACR-01). | source-verified |
| Reachable | ✔ | No `available`/`prerequisite` gate on any of the four reads; `availableToolsForState` (`registry.ts:1054-1088`) filters only phase/admission/livestock/hire gates. Reads are phase `'*'`, so morning orientation works. | source-verified |
| Executed | ✔ | `get_upcoming_obligations.invoke` calls `upcomingNamedDeadlines(state, horizon)` (`finance.ts:1171-1179`); `get_programs.invoke` calls `fsaPaymentReadout` and `filedAcreageFor` (`observe.ts:1310-1345`); `get_fsa_payment.invoke` calls `fsaPaymentReadout` (`finance.ts:1861-1864`). | source-verified |
| Effective | ✔ / ✖ (deadline) | `fsaPaymentReadout` publishes base acres, filed acres, planted acres + source, eligibility, doc closure, gross/net payment and verification (`fsa.ts:121-185`). Deadline rows come from `upcomingNamedDeadlines` (`finance.ts:266-272`) and `fsaElectionDeadlineFor` / `FSA_DEADLINE_BASIS_DAY` (`finance.ts:1180-1185`). Two authorities -> ACR-02. | source-verified |
| Observable / recoverable | ✔ reads; ✖ recovery hint | `get_programs` publishes `enablingTools: ['apply_grant','file_acreage_report','close_program_documents']` (`observe.ts:1368-1372`); `Observation.programHints` maps `arc_plc:*` rows to `get_programs` (`observe-views.ts:1695-1705`). Notice-level enabling tools are covered in stage 3. | source-verified |
| Settled / durable | ✔ | All four handlers return `{ state, code, data }` unchanged (`finance.ts:1871-1873, 2053-2060`, `observe.ts:1310+`); no ledger or marker writes. | source-verified |
| Repeatable / economical | ✔ / not verifiable | Reads are pure; repetition is safe. Profitability is not derived from a read. | source-verified / not re-probed |

## Complete trace

- **Public tools and exact schema**
  - `get_fsa_payment` — finance, action `get_fsa`, phase `'*'`, generated provider schema. Static export exposes `program_id`, `crop_id`, `year_index`, paging/filter keys and `dry_run`; `normalizeToolArgKeys` (`registry-types.ts:354-378`) mirrors `program_id→programId`, `crop_id→cropId`, `year_index→yearIndex`, so the handler's `stringArgAny(input,'crop','commodity','cropId')` and `yearIndex` reads are reachable. `spotCheck` is not in the provider schema (finance.ts:1863) but `acreageSpotCheck` is returned unconditionally (stage 3), so no capability is lost.
  - `get_programs` — observe, phase `'*'`, generated schema (`program_id`, `year_index`, paging keys).
  - `get_upcoming_obligations` — finance, phase `'*'`, `readOnly: true`, hand-written closed schema `horizonDays`/`horizon_days` integer 1..365 (`finance.ts:1138-1151`).
  - `get_observation` — observe, phase `'*'`.
- **Registration and availability:** domain arrays spread into `TOOL_REGISTRY` (`registry.ts:844-905`); `providerVisibleTools` = registry + admitted aliases (`:968-970`); `exportToolSchemas` uses the same admission set (`:1157-1217`). No `placeholder: true` on the named tools.
- **Handler / engine mutation:** none (reads). `fsaPaymentReadout` is state-derived from `fsaEligibilityForState` (`programs.ts:1051-1086`), `filedAcreageFor` (`:1101-1118`) and `fsaPlantedAcresForCrop` (`:1165-1196`).
- **Scheduler / Night caller:** none in this stage; Night wiring is in stages 3 and 6.
- **Persisted state and invariants:** `programsState.applications`/`funds`, `state.programs.baseAcres` (`scenario.ts:793-796`: corn 20, soybean 16, winter_wheat 4; APH 180/55/65), `state.fields` (single leased 40-acre `F-001`, `scenario.ts:707-710`). Invariant hub `assertStateInvariants` (`invariants.ts:127, 153`) calls `assertProgramsState` (`invariants-extra.ts:1970-2023`) — see ACR-06.
- **Observation / alert:** `upcomingNamedDeadlines` adds `fsa_election` at `fsaElectionDeadlineFor(day)` → `apply_grant`, `fsa_acreage_report` at day 137 → `file_acreage_report`, `fsa_payment` at day 215 → `close_program_documents` (`finance.ts:261-272`). `observe-alerts.ts:986-1013` instead emits **both** `fsa:election` (dynamic deadline) and `fsa:election_basis` (day 30) and points `fsa:payment` at `get_fsa_payment`. That is ACR-02's read-side evidence.
- **Ledger / NAV settlement:** none at orientation.
- **Exact source symbols:** `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `#upcomingNamedDeadlines`; `src/farmbench/tools/registry/observe.ts#observeToolEntries`; `src/farmbench/engine/fsa.ts#fsaPaymentReadout`; `src/farmbench/engine/programs.ts#fsaEligibilityForState`, `#fsaPlantedAcresForCrop`, `#filedAcreageFor`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas`.

## Findings raised here

- **ACR-02 (High)** — dual election-deadline authorities; see stage 2 and `findings-and-fixes.md`.
- **ACR-01 (Critical)** — the advertised enabling tool for the acreage deadline is not expressible; see stage 2.

## Fixes and regressions

See [findings-and-fixes.md](findings-and-fixes.md) for ACR-01 and ACR-02. No additional stage-1 defect: all four orientation reads are live and non-destructive (source-verified), and no runtime probe was performed.
