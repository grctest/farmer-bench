# 113 — Incident-command responder farmer (audit)

## Index

- `stage-1-trigger.md` — what may open an incident; auto-open from events
- `stage-2-playbook.md` — `INCIDENT_PLAYBOOKS` kinds, actions, costs
- `stage-3-response.md` — `respondToIncident` once-only action application
- `stage-4-containment.md` — Night losses, containment fraction, deadlines
- `stage-5-evidence.md` — `scoreEventResponse` advisory status, observation
- `findings-and-fixes.md` — ranked findings, exact fixes, proposed +/- regressions
- `verification.md` — read list, grep/symbol checks, arithmetic, limits

## Persona recorded (prompt §2)

- Seed: `7919`; ruleset: single mode only; opening: standard session opening
- Horizon: 365 days plus repeat-incident checks
- Runtime: **NOT re-probed** (operator HARD limits). Claims are labelled
  **source-verified** / **source-derived arithmetic** / **not re-probed**.
- Per prompt §2: an event-response grade is treated as **advisory unless a
  real ledger/state effect is proven** — costs/losses are proven in source;
  the numeric score itself is not (stage 5).

## Verdict (technical and economical kept separate)

**Technical verdict: PARTIALLY FUNCTIONAL — playbooks live, trigger and
repeatability gates fail.** Auto-open from catalogue events, per-action
ledger costs, Night unmitigated losses, and status observation are all wired
(source-verified). But `open_incident` lets a caller invent any incident with
no event/state precondition (INC-03), incidents are retained forever against
a lifetime cap of 12 (INC-01), and a second same-kind/same-day open mints a
duplicate id that the invariant hub rejects wholesale (INC-02). Deadline
reporting in the response result slides with the current day (INC-04).

**Economic verdict: CONDITIONALLY SOUND, UNPROVEN as a strategy.** For a real
incident, responding is strongly favoured by the published arithmetic:
full playbook ≈1,200–9,000c once vs ignoring at up to
`lossPerDay × (1−0.75·containment) × compoundFactor` for up to 4 loss nights
(e.g. barn fire 45,000c/day). Containment is all-or-nothing over the action
list, so partial response still reduces each loss night by up to 75%.
But invented incidents, the 12-lifetime cap, and no runtime probe mean
season profitability for this persona is **not established**.

## Prompt-note disposition (113)

- "No findings reproduced; all five helpers live; advisory score disclosed":
  **confirmed in source** for liveness (grep in `verification.md`) and for
  the manual-incident `ADVISORY_ONLY` label (`emergency-response.ts` registry
  `:89-91`). The defects above are in trigger/repeatability/deadline
  semantics, which the note did not claim closed.
- Prompt §4 lead `tools/registry/events.ts#computeNav` does not exist there;
  `computeNav` lives in `engine/scoring.ts:782` (grep-verified). Lead only.

## Top findings

| ID | Rank | Title |
|---|---|---|
| INC-01 | High | Lifetime cap: incidents never pruned/archived — after 12 ever, `openIncident` always `RECORD_CAP_EXCEEDED`, auto-open silently skipped |
| INC-02 | Medium | Duplicate incident id for same kind+day (draw keyed only by seed/day/kind) → invariant-invalid state, generic dispatcher rejection |
| INC-03 | Medium | Caller-invented incidents: `open_incident` needs no event/state precondition; flood/replant actions grant fleet-wide effects with no matching hazard/failed stand |
| INC-04 | Medium | Deadline semantics: response `deadlineDay` slides from current day; Night loss ignores `deadlineTick`; escalated status resets to `open` after one late action (1.5× premium bypass) |
| INC-05 | Low | Two different `responseScore` definitions (severity-scaled 0–1 in tool result vs completion % in observation) |

## Gate summary (§3)

| Gate | Result (source-verified) |
|---|---|
| Exposed | Pass — 3 tools, all 8 playbook kinds, generated schemas |
| Reachable | Partial — auto-open reachable from events; manual open unrestricted (INC-03) |
| Executed | Pass — each action once, `remainingActions` correct, 1.5× late charge on first late action |
| Effective | Pass for cash; partial for assets (flood/replant only) |
| Observable/recoverable | Partial — alerts/status correct; response-result deadline wrong origin (INC-04) |
| Settled/durable | Pass — ledger posts once per action/loss-night; persisted in extended systems |
| Repeatable/economical | **Fail** — INC-01 (cap), INC-02 (duplicate id) |
