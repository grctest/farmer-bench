# Verification — species-chore steward farmer

Evidence class policy: every claim below is **source-verified** (traced in current `src/` on 2026-11-27) or **committed-artifact** (prior report, lead only). No fixed-seed dispatcher probe was authorized or run; runtime behavior is **not re-probed**. Seed/ruleset/opening scenario/horizon of the design are recorded where documented (365-day horizon, four-phase day), but no run evidence is claimed. No `bun test`/check chain/provider was run.

## Overall verdict
- Technical support: **Partially functional** (5 of 7 stage gates pass or mostly pass; 2 partial).
- Economic viability: **Not verifiable** — no authorized fixed-seed run; source-only arithmetic cannot prove a dispatcher path succeeds or that net profit is positive.

## Gate summary
| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | exactly one entry per tool: `tools/registry.ts:177,179,191`; phases `M/A/E` for mutations, `*` for reads; no placeholders found in these entries |
| Reachable | pass | owner operator exempt (`routine-husbandry.ts:135`); `register_species_detail` free; guardian dog in animal catalog (`animals.json:133`) |
| Executed | partial | handlers → engine → ledger traced; walk control refresh dead for own-herd risk (F1) |
| Effective | partial | litter/health/care persist; eggs are accrual-only (F3) |
| Observable/recoverable | partial | full alerts in observation but status count-only (F2); missed notice unconsumed (F4) |
| Settled/durable | pass | `postLedgerEntry` single debit/credit, cash from ledger balance; ordinal stamps cross year boundary |
| Repeatable/economical | not verifiable | no runtime probe; costs are real, payoff indirect |

## Symbol-location audit (prompt vs current source)
| Prompt-cited symbol | Current status |
|---|---|
| `SPECIES_CHORES`, `performSpeciesChore`, `speciesChoreAlerts`, `advanceSpeciesChoresNight` | present at cited `engine/species-husbandry.ts` (`:100,177,450,535`); `registerSpeciesDetail` also present at `:513` and re-exported through registry tool |
| `CARE_TASK_SPECS`, `careStatus`, `herdIsNeglected`, `recordCareTask` | present at cited `engine/care.ts` (`:54,274,326,368`); `careStatus` also consumed in `livestock-tick.ts`/`livestock-welfare.ts`/`observe-views.ts` |
| `registerPredation`, `predationRisk`, `advancePredationNight`, `installPredatorControl`, `predationAlerts` | present at cited `engine/predation.ts` (`:229,364,595,468,740`) |
| `createLaborSystem`, `runNightDomainPasses` | present at cited `engine/labor-system.ts` (`:719,678`); Night caller verified at `:701` |
| `speciesHusbandryToolEntries`, `predationToolEntries`, `livestockToolEntries` | present at cited registry files; `livestockToolEntries` at `tools/livestock/livestock.ts:81` |
| `livestockNavValueCents` | present, but owner is `engine/zone-observability.ts:304` (as cited); `scoring.ts:63` imports it |
| `observe.ts#buildObservation`, `observe-views.ts`, `observe-alerts.ts` | present; species alerts projected at `observe-views.ts:2880` |

## Probe limitations
- No `bun test`, full check chain, CLI/script, live model provider, or dispatcher probe was run. Seed/ruleset/opening scenario/horizon: not re-probed; design horizon 365 days documented in `lat.md/`, no artifact dated evidence used as proof of current behavior.
- Runtime success, exact net cash/NAV for the persona, duplicate-call recovery under a live session, and year-boundary persistence are **not re-probed**.
- All source line numbers are from reads on 2026-11-27; parallel remediation edits may shift them.
