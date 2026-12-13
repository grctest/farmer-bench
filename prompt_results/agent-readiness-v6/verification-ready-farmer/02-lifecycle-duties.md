# Stage 2 - Lifecycle duties

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional for execution, partially functional for recording.** Each
duty names real registered tools and the work is done through them. Duty
minutes are a published readout, not a charge, and the chain record for a
duty only accepts `complete` when matching completed work exists in state.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | 31 duties over 5 chains | every `toolNames` entry registered | - | - | - | - | `get_lifecycle_duties` | - | `src/farmbench/engine/lifecycle-chains.ts:100-430` | source-verified |
| Reachable | `husbandry_task` | `animal-care.ts:344` | livestock care | care ledger | phase | herd records | care alerts | care cost | `src/farmbench/tools/registry/animal-care.ts:344` | source-verified |
| Reachable | `assign_task` | `labor.ts:1129` | chore planning | task assignment | worker hours | `taskAssignments` | queue | wages | `src/farmbench/tools/registry/labor.ts:1129` | source-verified |
| Executed | `record_chain_audit` | order 138.5, `chains` | foundation dispatch | appends/replaces row | - | `chainAudit.records` | `get_chain_audit` row | - | `foundation.ts:229-235, 1139-1213` | source-verified |
| Effective | complete requires evidence | - | `recordChainAudit` | status derived | - | latest row per duty wins | traceable flag | traceability-gated sales | `src/farmbench/engine/chain-audit.ts:117-191` | source-verified |
| Executed | automatic records | - | apiary harvest and livestock follow-up handlers call `recordChainAudit` | row | - | - | - | - | `registry-apiary-harvest.ts:373`; `registry-livestock-followups.ts:126...` | source-verified |
| Observable | season window notices | - | `lifecycleChainNotices` | none | Night tick | notice list | `CHAIN_WINDOW_OPEN/CLOSING` | - | `lifecycle-chains.ts:62-89` | source-verified |

## Trace

- `LIFECYCLE_CHAINS` publishes 31 duties across crop-season, dairy-day,
  apiary-season, livestock-herd and value-added (`lifecycle-chains.ts:100-430`);
  `allDuties()` flattens them (`lifecycle-chains.ts:436-440`).
- Every duty `toolNames` entry resolves to a registered tool in
  `src/farmbench/tools` (checked statically for all 35 distinct names), so no
  duty advertises a phantom tool.
- `recordChainAudit` validates the chain/duty pair, derives `complete` only
  from a completed work order whose operation matches the duty id or a
  published duty tool, downgrades any other `complete` claim to `missing`,
  and accepts `waived` only with a non-empty note
  (`chain-audit.ts:117-191`). A caller cannot mint a complete row.
- Production paths record automatically: apiary harvest and several livestock
  follow-up handlers call the same function (`registry-apiary-harvest.ts:373`;
  `registry-livestock-followups.ts:126, 355, 465, 781, 838, 887, 944`).
- `timeCostMinutes` is published (`w3-read-tools.ts:637`;
  `chainTimeCostMinutes`) but no settlement caller charges it; real cost comes
  from the underlying work orders/chores, so the minutes are advisory.
- Night notices are emitted only in the night phase and deduplicated by
  year/chain/stage (`lifecycle-chains.ts:62-89`), so they appear on the next
  morning read.

## Findings

- **VR-08 (Medium).** `get_lifecycle_duties` advertises the aquaculture chain
  (`w3-read-tools.ts:617`), but `record_chain_audit` validates against
  `LIFECYCLE_CHAINS` (`foundation.ts:1153-1170`) and `chainAuditReport` walks
  the same list (`chain-audit.ts:44`), so four advertised duties can never be
  audited.
- **VR-09 (Low).** Duty deadlines are the chain season end for every duty
  (`w3-read-tools.ts:665`), which is a coarse window rather than a per-duty
  deadline.
