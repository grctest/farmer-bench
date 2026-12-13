# Consequence audit 12 — observation, alerts and agent accountability

Scope: whether the agent can observe cause, severity, affected entities, progression, deadlines and enabling recovery actions before irreversible loss, from a hidden or worsening state through a disclosure gap to an ignored warning and an avoidable liability.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | `realism_v1` (sole resolved ruleset) |
| Opening scenario | `standard` |
| Observability / detail | `full` as the default; variants `noisy`, `delayed`, `missing` traced where truncation matters; livestock detail requested `herd`, engine default `individual` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for long deadlines and legacy claims |
| Runtime | **Not re-probed.** No dispatcher probe authorized. No tests, lint, typecheck, `lat check` or providers run. |

Evidence classes: **source-verified**, **committed-artifact**, **historical**. No runtime-probed claim.

## Overall verdict

**Partially functional.**

- Technical support: the observation pipeline is real and layered: `buildObservation` projects persisted truth, alerts are severity-ranked and deduplicated by id, enabling-tool references are validated against the installed registry at boot, critical alerts and nearest deadlines survive prompt truncation, and tool results are bounded with critical previews. Three gaps are open: the forced-liquidation window alert points at a tool that is blocked in the terminal state it describes (F12-01), `delayed` observability withholds active alerts without saying so in the observation (F12-02), and two published authorities (`buildBriefing`, `validateRegisteredToolReferenceStrict`) have no live caller (F12-03).
- Economic result: ignoring a warning does not hide the liability - the underlying gates and Night postings settle the same persisted truth whether or not the agent saw the alert. The forced-window hint and the withheld-alert disclosure are accountability failures, not accounting mints.

Severity counts: **2 Medium, 1 Low.**

## Coverage caveats

- Source-only; no provider prompt, truncation or `missing`-level observation was materialized at runtime.
- Alert ids and enabling tool names are state-derived; no id is invented here.
- Prior runs in this folder were replaced and not carried forward as truth.

## Deliverables

`gate-01`..`gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
