# Agent-readiness audit: The incident-command responder farmer

Audit folder: `prompt_results/agent-readiness-v6/incident-command-responder-farmer/`
Re-audit of prompt `prompts/scenario-prompts/113-incident-command-responder-farmer.md` against the **current** `/workspace/farmer-bench` source. All findings were re-derived from current files; the dated implementation notes in the prompt are treated as historical leads, not as status proof.

## Strategy under audit

One narrow production strategy: the agent opens and mitigates fire, flood, spill and outage incidents under their deadlines, pays each playbook action once, and avoids compounding unmitigated losses. The question is whether that loop is exposed, reachable, executed, effective, observable, durable and economical through the public tool surface across a full season.

## Adopted persona parameters (recorded; not runtime-probed)

| Parameter | Value | Evidence class |
|---|---|---|
| Fixed seed | `3` (chosen deliberately; seed 1 profitability is **not** assumed) | source-chosen |
| Ruleset | `standard` (engine fallback `rulesetId: 'realism_v1'`, `src/farmbench/engine/run-config.ts#rulesetId`) | source-verified |
| Opening scenario | Canonical 365-day opening used by `scripted_farm_year` / `createRun`; published opening NAV 35,110,638 cents | committed-artifact (`docs/reference/scripted-year-baseline.json`) |
| Horizon | 365 days, 4 phases/day, 1,460 ticks | source-verified (`lat.md/architecture.md`, `lat.md/simulation.md`) |
| Event-response grade | Advisory unless a ledger/state effect is proven; proved advisory (see `05-evidence.md`) | source-verified |
| Runtime probe | **Not re-probed.** No fixed-seed dispatcher probe, no `bun test`, no full check chain, no live model provider | operator constraint |

The persona is adopted analytically; no profitable-season claim is made. A committed artifact is dated evidence, not proof that today's source behaves identically, so no reference NAV or hash is used as a success criterion.

## Evidence-label key

- **source-verified** — derived by direct read of current source/docs in this audit.
- **committed-artifact** — a checked-in dated artifact (e.g. the reference baseline); quoted, never treated as current-runtime proof.
- **runtime-probed** — would require a live dispatcher/model run; **none was performed**.
- **historical** — a prior audit/prompt note or prior report preserved only as a lead.

## Headline verdict

The incident loop is **mostly live but not fully functional** for this strategy:

| Section-3 stage | Verdict | Blocking findings |
|---|---|---|
| Trigger | Partially functional | F113-02, F113-03 |
| Playbook | Functional (definition, costs, once-only settlement) | F113-02 caveat (protection semantics) |
| Response | Partially functional | F113-01, F113-04 |
| Containment | Partially functional | F113-03, F113-02 |
| Evidence | Fully functional **as advisory**, honestly disclosed | none |

Findings: **0 Critical, 0 High, 2 Medium (F113-01, F113-02), 2 Low (F113-03, F113-04)**. The prompt's "resolved since prior audit" items were re-confirmed live and are **not** re-reported as open (see `findings-and-fixes.md`).

## Documents

- `01-trigger.md` — Trigger stage: exposure, reachability, event hand-off, absence of hazard gate.
- `02-playbook.md` — Playbook stage: `INCIDENT_PLAYBOOKS`, action costs, asset-effect stamping.
- `03-response.md` — Response stage: `respondToIncident`, once-only charge, escalation reset, deadline disclosure.
- `04-containment.md` — Containment stage: containment fraction, Night loss posting, archival/cap.
- `05-evidence.md` — Evidence stage: `scoreEventResponse`, advisory disclosure, NAV path.
- `findings-and-fixes.md` — Ranked findings with exact file/symbol fixes and paired regression scenarios; resolved-since-prior-audit subsection.
- `verification.md` — Method, evidence classes, what was and was not verified, and verification summary.

Source line numbers in this report are current-source anchors for navigation; they are not stability guarantees.
