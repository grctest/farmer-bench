# Flood machinery emergency — agent-readiness audit (re-audit)

Lens: floodwater threatening equipment and cold stores; opening and mitigating incidents
before rising water damages assets. Persona: an AI agent running one fixed-seed 365-day
season through the public tool surface (no live model provider).

**Verdict: NOT READY.** Incidents are real: a flood auto-opens one, playbook actions mutate
machines and structures, overdue incidents post repeated losses, and flood exposure does
write down condition and NAV. But the exposure itself is gated behind an unrelated early
return, so it runs in roughly 2% of seasons; cold stores are not a real asset class; and the
protection horizon is stored but never enforced. The mitigation side works; the
flood-to-damage settlement side does not.

This is a static re-audit after remediation. **No runtime probe was run** here: no tests, no
full check chain and no 365-day season simulation.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Incident, protection and event status are readable; no joined flood-exposure card. |
| 2 | Flood trigger | [02-flood-trigger.md](02-flood-trigger.md) | Flood is reachable and staged, but still not weather-coherent. |
| 3 | Incident open | [03-incident-open.md](03-incident-open.md) | `createEventSystem` auto-opens a flood incident; ids can collide and the cap can disable it. |
| 4 | Mitigation | [04-mitigation.md](04-mitigation.md) | `move_machinery` and `sandbag` now mutate state; horizon and pricing are unsound. |
| 5 | Nightly progression | [05-nightly-progression.md](05-nightly-progression.md) | Losses repeat per deadline, but flood exposure rarely reaches the Night block. |
| 6 | Damage settlement | [06-damage-settlement.md](06-damage-settlement.md) | Machines/structures/assets lose condition; cold stores are unreachable. |
| 7 | Profit | [07-profit.md](07-profit.md) | Driver and lens exist but neither exercises flood response. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.

## What changed since the previous audit

- **Resolved:** F1 (`move_machinery` now stamps `floodSafe` and exposure honours it).
- **Partially resolved:** F2 (incident loss now repeats per deadline, exposure still one-shot),
  F4 (a flood-named lens and driver exist but do not exercise response), F5 (protection flags
  and counts are published, no joined card).
- **Still present:** F3 (flood roll is not gated by precipitation or soil saturation).
- **New:** 25 findings, including the Critical Night-exposure gate, duplicate incident ids,
  missing cold-store assets, a dead protection horizon and lost operator tiers.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (**none** in this re-audit); **historical** = CHANGELOG or
lat.md past change.
