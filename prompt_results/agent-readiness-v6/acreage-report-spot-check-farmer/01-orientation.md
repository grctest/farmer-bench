# Stage 1 — Orientation

Horizon 365d; seed: none executed (runtime not re-probed). All claims **source-verified**.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation / alert | Ledger / NAV / invariant | Evidence | Stage verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `get_fsa_payment` (target year, `programId=arc_plc`, `crop`, `spotCheck`), `get_programs`, `get_field_status`, `get_observation`, `get_upcoming_obligations` | `get_fsa_payment` order 37, phase `*`, domain finance (`tools/registry/finance.ts:1542`); `get_programs` order 30, phase `*` (`tools/registry/observe.ts:1306`); uniqueness enforced at registry construction (`tools/registry.ts:641-650` throws on duplicate) | `get_fsa_payment` → `fsaPaymentReadout` (`engine/fsa.ts:61`); `get_programs` → `fsaEligibility`+`fsaPaymentReadout` (`observe.ts:1328,1348`) | `acreageSpotCheck` published in readout data (`finance.ts:1604`) | Read-only; no posting | source-verified | Pass (exposure) |
| Reachable | Same reads need no prerequisites | `availableToolsForState` phase+prerequisite filter (`registry.ts:745-764`); these reads have no `prerequisite` | — | Deadlines listed even before election in `get_programs` only per elected crop (`observe.ts:1315-1325`) | — | source-verified | Partial: no election ⇒ no per-crop FSA deadlines in `get_programs` |
| Effective | — | — | — | **Divergent**: `get_programs` eligibility uses `enrolledDay: state.clock.day` (`observe.ts:1329`) ⇒ `MISSED_ENROLMENT` after day 30 even if elected day 10; `fsaPaymentReadout` uses recorded `fsaElectionDayFor` (`fsa.ts:75-82`) | Night pays regardless (see 07) | source-verified | **Fail**: three reads, three answers |
| Observable | `get_upcoming_obligations` deadlines | `finance.ts:228-230`: election due **day 30** only; acreage enabling tool **`apply_grant`** (not `file_acreage_report`); payment day 215 → `close_program_documents` | — | `observe-alerts.ts:858-885` publishes election due **345** (`fsaAuthoritativeDeadlineDay`) **and** basis **30**, acreage enabling tool **`file_report`** | — | source-verified | **Fail**: enabling tools/deadlines contradict across tools (91-A01/A03) |
| Settled/durable | — | — | — | Leased ground: planted evidence from any field incl. leased (`fsaPlantedAcresForCrop`, `programs.ts:1051-1078`); lease-only fallback = base acres (see 03) | — | source-verified | Partial |

## Trace

Registry (`TOOL_REGISTRY`, `registry.ts:584`) → `providerVisibleTools` = non-placeholder (`registry.ts:771`) → dispatcher (`invokeTool`, `runner/dispatcher.ts:967`; `validateToolArgs`, `runner/tool-validation.ts:106`, normalizes keys then Ajv-checks generated/declared schema). Orientation reads themselves mutate nothing. The failure is semantic: deadline authority is published three ways — day 30 (`FSA_ENROLMENT_DEADLINE_DAY`, `programs.ts:123`, = `FSA_DEADLINE_BASIS_DAY` in `calibrated-finance.ts:323`), signup window 259–345 (`FSA_CALIBRATED_RULES`, `calibrated-finance.ts:289-298`, `fsaSignupOpen:301`), and authoritative end day 345 (`fsaAuthoritativeDeadlineDay:325`). The prompt's still-open **A-01 is confirmed present** at these owners, and `get_programs` adds a fourth interpretation (`enrolledDay = today`).

Findings: 91-A01, 91-A03, 91-A04.
