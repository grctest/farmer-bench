# Verification — guardian dogs

## Evidence contract

- Read the committed `lat.md/` map: `lat.md/lat.md` (index), `lat.md/livestock.md`,
  `lat.md/livestock-systems.md`, plus `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`,
  `lat.md/tools.md` and `lat.md/glossary.md`; `lat.md/tests/**` and `.cache/**` excluded.
- Prompt-named `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`
  and `navigation.md` do not exist; their absence is recorded.
- Source-first: `animals.json` (guardian_dog row), `livestock-constants.ts`,
  `species-husbandry.ts`, `predation.ts`, `wellbeing-system.ts`, `care.ts`,
  `livestock-welfare.ts`, `livestock-tick.ts`, `livestock-tick-helpers.ts`,
  `livestock-sale-gate.ts`, `registry-livestock-sales.ts`, `registry-livestock.ts`,
  `registry-livestock-depth.ts`, `invariants-livestock.ts`.
- Prior `08-guardian-dogs` artifacts were read as historical leads and every finding re-checked.

## Source-derived checks performed

| Check | Result |
|---|---|
| Catalog `guardian_dog`: yard, `cattle-grain`, empty products, `0-4 working dogs` | Confirmed |
| `WORKING_DOG_CAP === 4`; overrun code `WORKING_DOG_LIMIT_EXCEEDED` | Confirmed |
| Buy path `yardSiting.secured = housing === 'confined'`; no predation seam created | Confirmed |
| `repair_yard` refusal for range without structure; `water_yard` preserves `secured` | Confirmed |
| `guardianWalkReduction` = 0.55 ceiling × freshness(30d) × head × health(floor 40) × yard gates | Confirmed |
| `assignGuardian` validates species/head/health/walk and raw-id cap 4 | Confirmed |
| Predation kill clears walk stamp when the dog herd empties | Confirmed |
| Bite readout flat vs Night poster incident-driven | Confirmed |
| Legacy `guardian_dog` control accepted by invariant but filtered by risk | Confirmed |
| No `guardian_dog` refusal in live sale/auction paths | Confirmed (GD-05) |

## Authorized probe evidence

None. No dispatcher probe was authorized or run; runtime behavior is **not re-probed**.

## Replay and year-boundary assertions (source-derived, not executed)

- Walk chore: one claim per chore per phase (`lastChorePhase` guard); a repeat returns
  `PRECONDITION_FAILED`.
- Assignment: duplicate guardian ids are rejected (`current.includes`).
- Bite liability: notice stamp per day plus incident history length 1 prevents a same-day double post.
- Year rollover does not reset health, care ages, walk stamps, yard, assignments, predation
  history, mortality debt or liabilities; all are absolute-ordinal or append-only.
- Walk freshness reaches zero after 30 days, so an unworked dog cannot retain deterrence across a year.

## Explicit non-re-probed statements

- No full test suite, lint, typecheck, `lat check` or check chain was run.
- No app, dispatcher, live model provider or Night simulation was executed.
- Kill frequencies, bite rates and 730-day carry-over are source-derived, not measured.
