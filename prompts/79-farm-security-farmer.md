# Prompt: The farm-security farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a loss-prevention officer** whose edge is deterrence — installing lights, alarms, locks, and GPS trackers, running patrols to refresh the deterrence clock, and raising and investigating alarms so theft losses collapse. The purpose is to find out whether this narrower security tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Farm security (controls, patrols, alarms, deterrence factors, theft nights).
- `lat.md/machinery-labor.md` — Acquisition and auctions (machine value worth protecting).
- `lat.md/finance.md` — Night settlement (transfer/theft passes), Ledger postings for controls and losses.
- `lat.md/community-welfare.md` — Community standing (neighbour effects of alarms and patrols).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — security tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night theft passes, and the public tool surface are supposed to work, and what a hardened farm is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this un-robbed farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys controls at the sites that need them, patrols on schedule, answers every alarm with paid response work, and tracks deterrence against losses. It does not expand, trade, or run production enterprises beyond what must be protected — deterrence is the whole edge, and unlike infrastructure or power farmers it tests the theft-loss path rather than the failure path.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_security_status`; does the agent see controls, coverage, power needs, and deterrence?
2. **Installation** — buying lights, alarms, locks, and GPS at farm sites with costs and coverage.
3. **Patrols** — paid patrols refreshing the multi-day deterrence clock.
4. **Alarms** — raising alarms, investigating them, and paying for response work.
5. **Deterrence math** — cameras, controls, and patrol recency combining into the theft multiplier.
6. **Losses** — Night theft severity scaled by deterrence, and its ledger posting.
7. **Profit** — does a fixed-seed 365-day year reward security spend and punish unprotected sites through avoided losses, or is security cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a hardened farm. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/farm-security.ts#` (`SECURITY_CONTROLS`, `installSecurityControl`, `runSecurityPatrol`, `raiseSecurityAlarm`, `investigateSecurityAlarm`, `theftDeterrenceFactor`, `securityAlerts`).
- `src/farmbench/engine/finance/transfers-night.ts#theftNight` — severity loss multiplied by the deterrence factor and posted.
- `src/farmbench/engine/automation-assets.ts#installedSecurityCameras` interplay with serviced-camera deterrence, and power needs gating controls.
- `install_security_control`, `run_security_patrol`, `raise_security_alarm`, `investigate_security_alarm`, `get_security_status` tools — are site, control, and response arguments expressible and settled?
- `src/farmbench/engine/observe.ts#buildObservation` — do coverage gaps, alarm state, and deterrence decay surface with enabling tools before a theft night?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit production depth, insurance claims, or community relations beyond alarm effects except where a security decision directly changes them. The lens is whether theft deterrence is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/farm-security-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
