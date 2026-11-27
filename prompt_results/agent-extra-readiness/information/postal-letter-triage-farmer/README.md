# Postal-letter-triage farmer — readiness audit index

Scope: one narrow systems lens — **do the required actions in delivered letters actually dispatch tools and carry real, connected value through the public tool surface and a 365-day season?** The audit adopts an agent playing a fixed `--seed 1` year, receives mail through `manage_mail`, opens/flags/routes each letter, traces the forage lab report to a tested value, and checks whether routing mutates state and settles into an outcome. It does not audit home life, succession, general profitability, or professional consultations except where a letter's required action would change them.

## Probe setup

All observed results below were produced by running the repository through its public tool surface with Bun ≥ 1.3.14 (`/workspace/.tools/bun`, v1.4.4) under `FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-07`. The probe scripts live outside the audited tree at `/tmp/opencode/probe-information-07-letters.ts`, `-fullyear.ts`, `-forage.ts`, and `-effects.ts`. No report value was hand-authored; every JSON field quoted below is an actual observed probe output. A concurrent agent transiently broke the unrelated `src/farmbench/engine/soil-grading.ts` mid-run; one supplementary probe was re-run successfully after that agent fixed it. No source file was modified by this audit.

| Probe | Command | Observed |
|---|---|---|
| Toolchain smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases advanced, stateHash `e4f7b0d0…` |
| Registry/tool exposure | `TOOL_REGISTRY` introspection under `--seed 1` | 403 tools; `manage_mail` present in `observe` domain, phase `M/A/E`, no availability predicate; `test_forage`/`consult_union_rep` absent |
| Observation before mail | `buildObservation(createRun({seed:'1'}).state)` | 31 keys, no `letters`/`mail` view, zero letter alerts |
| Letter arrival | `invokeTool(session,'manage_mail',{action:'receive',count:5})` | `ok:true`, 5 letters: 3×`lab_report`/`test_forage`, 1×`records_request`/`file_log_entry`, 1×`supplier_flyer`/`none`; arrival days 1,2,4,5,5 |
| Observation after mail | `buildObservation` at day 5 | 5 `Unrouted letter: <subject>` alerts; no required action, due-day text, or enabling tool in the message |
| `manage_mail list` | dispatcher invoke | returns id/arrivalDay/dueDay/subject/opened/flagged/routedTo; omits `requiredAction` and `reliability` |
| `manage_mail open` + `flag` | dispatcher invoke | `ok:true`; template surfaced via `LETTER_TEMPLATES` |
| `manage_mail route` (lab_report) | dispatcher invoke, `toolName:'test_forage'` | `ok:true`, `matchesRequired:true`, stored `routedTo:'test_forage'`, **`dispatched:null`**, `financeUnchanged:true`, ledger/notices unchanged in the clean re-probe |
| Named required-action tools | `invokeTool` for `test_forage`, `consult_union_rep`, `file_log_entry`, `schedule_delivery` | `UNKNOWN_TOOL`, `UNKNOWN_TOOL`, `OK`, `VALIDATION_ERROR` (`bushels:0`) |
| Injected-dispatcher contrast | direct `routeLetter(...,dispatch)` | request `{toolName:'test_forage', args:{letterId,action:'test_forage',reliability:'high'}}`, stored `dispatched:true` — seam works but is never injected in production |
| Full 365-day year | receive + open + route all letters, advance to tick 1460 | 1460 ticks, 5 letters, 4 routed, **`dispatchedCount:0`**, cash 4,590,845 cents |
| Real forage test contrast | `testForageLot` then `advanceForageNight` | charge −4,500 cents, `rfv:77`, lot `valueCentsPerKg` 20→15, inventory `valueCents` 20,000→15,000 |
| Work-order/settlement effect | route a `file_log_entry` and a `test_forage` letter, snapshot `workOrders`/`notices`/`financeCash` around each route | both routes `ok:true`, `changed:false` — `workOrders:0`, `notices:15`, `financeCash:9540612` unchanged in both cases; `manage_mail` present in `exportToolSchemas` |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees about letters, required actions, and enabling tools before it acts.
2. [Templates](02-templates.md) — whether `LETTER_TEMPLATES` required actions are grounded in real state or decorative text.
3. [Tool exposure](03-tool-exposure.md) — registration, routing, schema, and fixed-seed callability of `manage_mail` and the named action tools.
4. [Routing](04-routing.md) — whether `routeLetter` dispatches a tool or only records intent.
5. [Lab report](05-lab-report.md) — whether the postal lab report is connected to a real test whose value changes state.
6. [Decision effect](06-decision-effect.md) — whether completing a required action changes a work order or settled outcome.
7. [Settlement](07-settlement.md) — whether letter-driven costs or benefits land in the ledger rather than only in text.
8. [Evidence and settlement](08-evidence-and-settlement.md) — whether a fixed-seed 365-day year produces observable dispatch evidence.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `routeLetter` dispatches only when a caller injects a dispatcher; the live `manage_mail route` path never does, so every letter route records intent only (`dispatched:null`; `dispatchedCount:0` over 1460 ticks).
2. **Critical** — `lab_report` and `union_notice` name required actions `test_forage` and `consult_union_rep`, neither of which is a registered tool (`UNKNOWN_TOOL` under `--seed 1`); the real tools are `manage_forage`/`manage_consultation`.
3. **High** — the postal lab report carries no tested value and its dispatch args omit `lotId`; the real forage test that *does* revalue inventory is reachable only through `manage_forage action=test`, not through letter routing.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/information-programs.md#Physical letters and light triage`, `lat.md/tools.md#Observations`, `lat.md/tool-catalog.md#Info, compliance, and systems`, `lat.md/tool-domains.md#Result codes` and `#Schema fallbacks`, `lat.md/error-model.md#Tool result codes`, `lat.md/crops.md#Forage enterprise`, `lat.md/invariants.md#Foundation and extra`, `lat.md/agent-readiness.md#Agent readiness audits`, `lat.md/simulation.md#Phase clock`.

## Blockers

- `lat check` (via the supplied `lat_check` tool) returns only "Check failed" with no diagnostics, and `lat locate`/`lat search` return no sections even for `information-programs#Physical letters and light triage`. The lat MCP tooling appears unavailable/degraded in this session; no `lat.md/` file was changed by this audit.
- A concurrent agent transiently corrupted `src/farmbench/engine/soil-grading.ts` (extra `}` at line 268) mid-run; it was fixed before final delivery and the supplementary probe was re-run successfully.
