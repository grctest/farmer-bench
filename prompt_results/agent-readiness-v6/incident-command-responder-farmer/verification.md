# Verification — incident-command responder farmer

## Method (operator constraints honoured)

1. Read the permitted design docs first: all non-test Markdown directly under `lat.md/` (focus `events-markets.md#Events`, `runner-scripts.md#Emergency response playbooks`, `environmental-systems.md#Worker safety`, `finance.md#Night settlement`), plus root `README.md` and `CHANGELOG.md`. Implementation map from `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` (plus `finance-night.md`, `scheduler.md`, `scoring.md`). Did **not** read `plans/` or `deferred/` for current status.
2. Adopted the persona analytically with a recorded fixed seed, ruleset, opening scenario and horizon (see `README.md`). Did not assume seed-1 or generic reference profitability proves the strategy.
3. Re-derived reality source-first from current files before using the prompt's dated notes; those notes were used only as leads.
4. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants, and searched for callers of every named helper.
5. **No tests, no full check chain, no fixed-seed dispatcher probe, no live model provider.** Runtime behaviour was **not re-probed**; dynamic claims are explicitly labelled as such. No source, test, catalog, config or `lat.md/` file was modified.

## Evidence classes applied

- **source-verified** — direct read of current source/docs in this audit. Used for every stage trace row and every finding.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` opening NAV / seed list; quoted only as dated evidence.
- **runtime-probed** — none. A fixed-seed public-dispatcher probe was explicitly skipped.
- **historical** — the prompt's "current implementation notes" and its prior-audit claims; used only to locate the still-open items and the resolved items.

## Symbol-level verification ledger

| Verification question | Current source evidence | Result | Class |
|---|---|---|---|
| Are the incident tools registered and provider-visible? | `tools/registry.ts#TOOL_REGISTRY` includes `emergencyResponseToolEntries` (line 182); `isAgentAdmitted` (962), `providerVisibleTools` (968), `exportToolSchemas` (1171). Entries have no placeholder/agentSafe gate. | Pass | source-verified |
| Do the tools have complete schemas? | `respond_to_incident` closed `{incidentId, incident_id, action}` (registry 53–69); `open_incident` generated closed schema exposing `kind`/`incidentKind` (`tools/input-schema-fallbacks.json`); `get_incident_status` read-only, no args. `validateToolArgs` (tool-validation.ts 252) + `normalizeToolArgKeys` (256) apply. | Pass | source-verified |
| Are playbooks live and distinct? | `emergency-response.ts#INCIDENT_PLAYBOOKS` (40–155): 8 kinds, distinct costs/deadlines/actions; callers in open/respond/alerts/Night/non-crop claim. | Pass | source-verified |
| Is an incident reachable from a real hazard? | `events.ts#createEventSystem` (1102–1143) auto-opens with descriptor; `isEventActive` (457–468); catalog probabilities non-zero (`events.json`, `events-breadth.ts`). | Pass | source-verified |
| Can the agent open one without a hazard? | `registry/emergency-response.ts` 29–41 passes no descriptor and performs no hazard check. | **Fail — F113-02** | source-verified |
| Does a response execute and charge once? | `respondToIncident` 443–572; `incidentResponseOnceKey` 431–440; `ledger.ts#postOnceKeyedLedgerEntry` 283 / `#hasLedgerOnceKey` 270; remaining actions from `remainingPlaybookActions` 289–298. | Pass | source-verified |
| Does escalation survive a partial response? | Line 500 resets `status` to `'open'` unless fully contained; `late` at 459 and 1.5× charge at 473–477. | **Fail — F113-01** | source-verified |
| Is the disclosed deadline stable? | `respondToIncident` 553 uses response day; `incidentAlerts` 760 and `disaster-recovery-view.ts` 254 use opened day. | **Fail — F113-04** | source-verified |
| Does containment bound the loss and post cash? | `advanceIncidentsNight` 622–734: `lossPerDayCents × (1 − 0.75×containment) × compoundFactor`, one posting per deadline under `incidentLossOnceKey`, 4-charge cap, cash refresh 725–733. | Pass | source-verified |
| Does the Night caller exist in the tick? | `labor-system.ts#runNightDomainPasses` 531 calls `advanceIncidentsNight`; invoked only when `isNight` (1173–1175). | Pass | source-verified |
| Are contained incidents archived? | Append-only writes at 410/546/732; no archive writer; `MAX_INCIDENTS = 12` cap at 374–376; `incidentContainmentRate` 766–773 counts all retained records. | **Fail — F113-03** | source-verified |
| Is protection bounded and id-validated? | `applyPlaybookAssetEffect` 257–285 stamps raw whole-farm flags; `infrastructure-assets.ts#protectAssetsFromFlood` 1663–1735 is the bounded authority; consumption at `events.ts` 1203–1223 and `applyFloodAssetExposure` 1740–1950. | **Fail — F113-02** | source-verified |
| Is invariants validation live? | `invariants-extra.ts#assertIncidentState` 2132–2154 bounds ids/kind/day/actions; no archive seam validated. | Pass (active list) | source-verified |
| Is the response grade a settlement authority? | `scoreEventResponse` (events.ts 1382) is pure; only caller is `registry/emergency-response.ts` 92; result labelled `responseBasis:'ADVISORY_ONLY'`/`'event'` (106–108); `disaster-recovery-view.ts` `advisory:true, gradePublished:false` (273–276); `scoring.ts` has no incident/containment/score symbol, reads cash at 839, `#computeNav` 1032. | Pass — advisory honestly disclosed | source-verified |
| Do costs/losses reach NAV? | `repairs` and `losses` postings credit `cash` (respondToIncident 503–543, advanceIncidentsNight 691–708); `scoring.ts` reads `state.finance.cashCents` at 839. | Pass | source-verified |
| Do the prompt's resolved items have live callers? | See `findings-and-fixes.md` "Resolved since prior audit" table. | Pass — not re-reported | source-verified |

## What was explicitly not verified

- No dispatcher probe was run (no fixed seed, ruleset, opening scenario or horizon was replayed through `invokeTool`). Whether any specific response call *succeeds at runtime* is therefore **not re-probed**; only its source path is verified.
- No `bun test`, check chain, typecheck or lint was run. No live model/LLM provider was invoked.
- Committed hashes and NAV figures from `docs/reference/scripted-year-baseline.json` were not recomputed and are not used as evidence that today's source behaves identically.
- Gameplay-UX, non-incident tech trees, household/succession content and contractor management are out of scope per prompt §5 and were not audited except where the incident loop directly touches them (insurance, nuisance, herd-incident, flood protection).

## Verification summary

| Section-3 stage | Gates passed / failed | Verdict |
|---|---|---|
| Trigger | 6 / 1 | Partially functional — F113-02, F113-03 |
| Playbook | 6 / 0 (1 caveat) | Functional; protection caveat = F113-02 |
| Response | 5 / 2 | Partially functional — F113-01, F113-04 |
| Containment | 6 / 1 | Partially functional — F113-03, F113-02 |
| Evidence | 7 / 0 | Fully functional as advisory |

Findings: **0 Critical · 0 High · 2 Medium · 2 Low**. Resolved-since-prior-audit items re-confirmed live: 5 of 5. Runtime re-probe: 0 (skipped by operator constraint).

The narrow strategy is therefore **source-verified as mechanically live but not clean**: costs and losses are real once-keyed cash postings, the grade is honestly advisory, and the remaining defects are the hazard-free trigger + persistent protection (F113-02), escalation reset (F113-01), missing archival (F113-03) and drifting deadline disclosure (F113-04).
