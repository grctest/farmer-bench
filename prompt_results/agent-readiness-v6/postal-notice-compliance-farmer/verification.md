# Verification — method, inventory, and claim limits

## Hard constraints honoured

- **No bash/shell** was used at any point. Investigation used only
  `read` / `glob` / `grep` / `lat_locate`.
- **No tests, lint, typecheck, `lat check`, scripts, or providers** were run.
  PASS/FAIL status of every committed test cited is therefore **not verified**;
  test files are committed-artifact evidence (read as text).
- **Writes only** under
  `prompt_results/agent-readiness-v6/postal-notice-compliance-farmer/`.
  No source, test, catalog, configuration, prompt, or `lat.md/` file modified.
- **Runtime NOT re-probed.** No dispatcher probe was run (the prompt permits
  one only with explicit operator authorization, which the operator’s hard
  constraints exclude). “Works”, “dispatches”, and similar verbs below mean
  “the source path exists and, on the stated preconditions, ends in that
  mutation” — source-verified, not observed.

## §1 document inventory

Prompt §1 required: all non-test Markdown directly under `lat.md/`, plus root
`README.md` and `CHANGELOG.md`. `README.md` (51 lines) and `CHANGELOG.md`
(48 lines) were read in full. **historical** for both; note `README.md:3`
publishes seeds 1–3 scripted-driver losses (−23,045,970 / −27,508,202 /
−16,597,981 cents) and `CHANGELOG.md:5-17` records regenerated references —
neither was re-executed or re-derived (generic reference profitability was not
used as evidence for or against the mail strategy).

`glob lat.md/*.md` inventoried **57 files** (agent-memory, api-barrels,
architecture, catalog, catalog-domains, catalog-loaders, cli-and-operations,
cli-commands, community-welfare, compliance-trade, core-primitives,
crop-operations, crops, design-decisions, engine-support, enterprise-economics,
environmental-systems, error-model, events-markets, finance, finance-night,
flowers, glossary, information-programs, invariants, land-water, lat,
livestock, livestock-systems, machinery-labor, marketing-channels,
nutrient-herd-detail, persistence, persistence-formats, precision-agronomy,
provenance-integrity, providers, public-api, runner-internals, runner-scripts,
scheduler, scoring, scripts-and-tooling, season-workflows, simulation,
spatial-internals, spatial-realism, state-model, state-seams, testing,
tool-catalog, tool-domains, tool-plumbing, tools, validity, validity-evidence,
weather).

Read in full and relied upon for design intent:
`information-programs.md` (esp. *Physical letters and light triage* :61-67 and
*Programs* :27-35), `engine-support.md` (*Effects and commands* :11-17),
`compliance-trade.md` (esp. *Records and logbooks* :81-87), `tools.md`,
`tool-plumbing.md`, `tool-catalog.md`, `scoring.md`, `invariants.md`.
The remaining inventoried files were enumerated and existence-checked but not
substantively relied upon for letter-specific claims; letter design intent is
fully carried by the eight files above plus the code itself. This is a stated
limitation, not a silent omission.

**Named-but-absent §1 map files (source-verified by glob):**
`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
`lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` do not exist
(`lat.md/agent*` matches only `agent-memory.md`). `lat_locate` for
`agent-readiness`, `Physical letters and light triage`, and
`letterActionDispatcher` returned “No sections matching query” (the titles exist
as headings inside `information-programs.md`/`engine-support.md`, read
directly). No `plans/` or `deferred/` material was used for current status.

## Code traced end-to-end (symbol existence + callers grep/read-verified)

| Hop | Symbol | File | Caller / consumer found |
|---|---|---|---|
| Registry | `lettersToolEntries`, `letterDispatcher` | `tools/registry/letters.ts:30-37` | `TOOL_REGISTRY` via `tools/registry.ts:68,146` |
| Registry assembly | `TOOL_REGISTRY`, `availableToolsForState`, `providerVisibleTools`, `exportToolSchemas`, `withDeclaredRequiredArgs` | `tools/registry.ts:278-421,544-580,584-638,745-772,837+` | dispatcher/provider prompt paths read |
| Validation | `validateToolArgs`, `normalizeToolArgKeys` (re-export) | `runner/tool-validation.ts:106-157`; `tools/registry-types.ts` via import | `invokeToolCore` guard at `runner/dispatcher.ts:1347-1373` |
| Invoke | `invokeTool`/`invokeToolCore` | `runner/dispatcher.ts:967+,1051+,1362` | session seed passed `:673,1589` |
| Handler | `manage_mail` invoke switch | `tools/registry/letters.ts:61-179` | — |
| Engine triage | `receiveLetters`, `openLetter`, `flagLetter`, `routeLetter`, `letterDispatchRequest`, `LETTER_TEMPLATES`, `lettersAlerts`, `lettersFor` | `engine/letters.ts` (full read) | alerts → `observe-views.ts:3398`; invariants → `invariants.ts:145` |
| Dispatcher | `letterActionDispatcher` | `engine/commands.ts:124-175` | only `tools/registry/letters.ts:3,33` (grep-verified); `executeCommand` unwired `:1-5` |
| Mutations | `testForageLot` (`forage.ts:1329`), `requestConsultation` (`consultation.ts:306`), `fileOperationsLog` (`operations-log.ts:199`) | engine | Night: `advanceForageNight` via `labor-system.ts:833,1425`; `advanceConsultationNight` via `finance-system.ts:198`; `applyDeliveryWindowMisses` via `market-system.ts:431` |
| Real delivery tool (bypassed) | `schedule_delivery` | `tools/registry/logistics.ts:1260-1359` (partial read) | letter branch does not call it |
| Observation | `lettersAlerts` → `buildObservation`; `namedDeadlines` | `observe-views.ts:3381-3491`; `observe-alerts.ts:489+` | letters absent from deadline projection (grep) |
| Settlement | `computeNav`, `stewardshipSignals` | `scoring.ts:782-788,952-981` | letters/ops-log read nowhere in scoring (grep) |
| Invariants | `assertLettersState`, `assertOperationsLogState` | `invariants-extra.ts:1646-1673,1867+`; hub `invariants.ts:145,150` | validates shapes only |
| Tests concentrated | — | `tests/unit/engine/letters.test.ts`, `tests/unit/entity-readiness/contractors-union-representative.test.ts`, `tests/unit/w4-records.test.ts`, `tests/unit/engine/precision-p2-fixes.test.ts`, `tests/unit/helper-readout-wiring.test.ts` (grep-located) | read, not run |

Every §4-named symbol was located: `receiveLetters` ✓, `routeLetter` ✓,
`LETTER_TEMPLATES` ✓, `lettersToolEntries` ✓, `letterActionDispatcher` ✓,
`computeNav` ✓, operations-log module ✓.

## Gate-by-gate summary (§3)

| Gate | Result | Basis |
|---|---|---|
| Exposed | **Partial** | Registered/provider-visible/M-A-E, but schema lacks required args/enums (F-08) and publishes non-tools as required actions (F-03) |
| Reachable | **Fail** | Pull-only minting; no scheduler/Night delivery; 12-letter lifetime cap (F-05) |
| Executed | **Partial** | 2 real mutations, 1 evidence-only, 1 fabricated, 1 no-op; codes collapsed (F-02/F-03/F-04) |
| Effective | **Fail** | Ignoring letters is free; lateness doesn’t block; records branch satisfies no obligation (F-06/F-07) |
| Observable & recoverable | **Partial/Fail** | Alerts + `list` disclose expiry; no fail-closed, no re-request, mis-route hides alert (F-01/F-06) |
| Settled & durable | **Partial** | Letter/ops-log state survives rollover in-state; ops evidence evicts at 120; `late` unpersisted (F-09) |
| Repeatable & economical | **Fail** | Re-route re-executes paid actions; second season blocked by cap; forged ids *are* rejected (positive) |

## Technical verdict (separate)

**NOT READY as a mail-driven season driver.** The loop is real enough to find
(registry → validation → handler → dispatcher → engine → Night → observation →
ledger), and forged-id/unopened/unarrived guards work. But five §3 gates fail
outright, including the two the persona depends on most: automatic/repeatable
delivery (F-05) and once-only effective action (F-01/F-02). A cautious agent
can use `manage_mail` as an occasional consult/forage-test shortcut; it cannot
“run the season from physical mail”.

## Economic verdict (separate, source arithmetic only)

**NOT PROVEN; dominated by ignoring mail.** Per-letter handling vs ignoring
(Δcash/ΔNAV, underlying business held equal, source-derived — not probed):

- `lab_report` acted-on: −4,500¢ fee, inventory revaluation factor 0.6–1.2 of
  lot value at Night (sign depends on lot quality, not on the letter’s RFV).
- `union_notice`: −5,000¢, no recognised asset; any payroll-gate value is
  available by booking `consult_union_rep` directly, letter or not.
- `records_request`: 0¢ / 0 NAV, and no filing cured.
- `delivery_confirmation`: 0¢ now, then −8¢ + standing loss at Night for the
  phantom booking the letter itself created — strictly worse than ignoring.
- `supplier_flyer` / any ignored letter: 0¢ / 0 NAV, no penalty exists to avoid.

No letter-specific price, premium, penalty-avoidance, or stewardship NAV term
was found in `scoring.ts`. Profitability of the *strategy* therefore cannot be
asserted on any seed from current source; the only potentially positive branch
(forage RFV revaluation) is a pre-existing `manage_forage` mechanic whose
expected value is lot-dependent and was not — and under the hard constraints
could not be — measured.

## Claims explicitly NOT verified

1. That any committed test currently passes or fails (tests were read, never run).
2. That a live provider session actually receives `manage_mail` in M/A/E
   (inferred from registry + dispatcher source only).
3. Persistence round-trip to disk for letters (no `letters` code in
   `persistence/`; whole-state serialisation assumed from architecture reads).
4. Any seed’s profitability, NAV delta, or lens outcome for mail strategies.
5. Full `haul_load` coupling to letter-minted bookings (logistics file read
   only around `schedule_delivery` :1250-1359).
6. The value of the union payroll gate in a full payroll cycle (consultation
   booking/reply traced; payroll consumption not traced — out of the letter loop).
7. Substantive content of the 49 inventoried `lat.md` files not listed as
   fully read above.
