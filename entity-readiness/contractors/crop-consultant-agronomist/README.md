# Crop consultant / Agronomist specialist — FarmBench individual-entity audit

Scope: the single paid specialist `agronomist` (label `Crop consultant`, id `agronomist`) and only those systems its consultation or its triggered action directly depends on (crop state, spray/fertilize/plan gates, fees, standing, the `crop_consultant` information source). Everything else is out of scope except as a direct dependency.

## Read set and method

All non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`, were read as **committed-artifact** intent. The current implementation map (`agent-readiness`, `remediation-state`, `code-quality-improvements`, `tool-catalog`, `tool-plumbing`, `tools`, `navigation`) was treated as the current map; `plans/`, `deferred/` and prior audits were not used to establish status. Note that the prompt's named docs `consultation.md`, `experts.md`, `information-sources.md`, `scouting.md` and `reputation.md` do **not** exist at `lat.md/` root in this tree; the live consultation design is `lat.md/information-programs.md#Professional consultations`, precision/scouting is `lat.md/precision-agronomy.md`, and reputation is documented only through `lat.md/community-welfare.md` (source of truth is `src/farmbench/engine/reputation.ts`). Findings were re-derived **source-verified** from current `src/` before consulting prior work; no `agent-readiness*/`, `code-quality*/`, sales or environmental audit was used to form a finding. `lat search` returned no results (no semantic index), so `lat locate`/direct reads were used.

No `bun test`, full check chain, live provider, or dispatcher probe was run (no operator authorization). Runtime is **not re-probed**. **No runtime success is claimed**; every finding is `source-verified` (or arithmetic derived from source). Committed artifacts are dated intent, not proof of today's behavior.

## Verdicts

| Axis | Result |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially supported** — the paid-information receipt loop (book → single 15000¢ charge → Night 3-day lag → persisted reply → status read → invariant check) is live; the agronomist-specific advice/effect loop is not. The only machine consumer of an agronomist reply is a spray gate that, because `conflict = true`, unconditionally and permanently blocks `spray_field` with no working second-opinion recovery. |
| Economic viability | **Not established / blocked as shipped** — source-verified 15000¢ debit to `professional_fees` and a cash/NAV reduction, but no reachable NAV-gain path from the reply; the sole effect is to forbid treatment. A fixed-seed 365-day profit attributable to this specialist was not probed and cannot be claimed. |

## Evidence labels

- `source-verified` — read directly from current `src/` in this audit (with exact file:line symbols).
- `committed-artifact` — design docs / committed files describing intent; not proof of current behavior.
- `runtime-probed` — none in this audit.
- `historical` — prior audits; may preserve IDs/probes only, not status.

## Persona / run frame (recorded, not executed)

Seed `42` (fixed, recorded), ruleset `standard`, opening scenario = default `createRun` opening state (no consultation seam), horizon 365 days / 4 phases per day. The frame is recorded for any future evidence; no dispatcher call was made under it. No seed-1/profitability figure is used as evidence for this specialist.

## Stage documents (§3)

| Stage | File | Bottom line |
|---|---|---|
| 1 Identity / discovery | [stage-1-identity.md](stage-1-identity.md) | Pass — profile, `crop` route, one registration, complete arg schema; name is `manage_consultation` not `request_consultation`. |
| 2 Advice vs record | [stage-2-advice-vs-record.md](stage-2-advice-vs-record.md) | Partial — reply is a bounded noisy string, never crop state; no free treatment; advice effect is now a spray *block* not a treatment. |
| 3 Lag / timing | [stage-3-lag-windows.md](stage-3-lag-windows.md) | Partial — 3-day lag enforced on `consult.reliability`; no crop-stage/PHI timing decision support, late-year fee loss. |
| 4 Booking / capacity | [stage-4-booking-capacity.md](stage-4-booking-capacity.md) | Pass — 24/6 caps, 12-char brief gate, arrival scheduling, safe rejections, no forged reply. |
| 5 Pricing / reliability | [stage-5-pricing-reliability.md](stage-5-pricing-reliability.md) | Partial — 15000¢ fixed, single charge; .86/.12/briefQuality computed but inert for agronomist because conflict dominates. |
| 6 QoS / enabling gates | [stage-6-qos-gates.md](stage-6-qos-gates.md) | Partial — topic/brief gates live; conflict disclosed only via status, and the spray gate turns it into a hard block rather than a disclosure-before-`treat`. |
| 7 Cancellation / failure | [stage-7-failure-modes.md](stage-7-failure-modes.md) | Partial — safe no-charge rejections; no recoverable second-opinion path. |
| 8 Fields / crops / machines | [stage-8-interaction.md](stage-8-interaction.md) | Fail — only machine effect is an unconditional permanent `spray_field` block; no `treat`/`change_plan`/`investigate` mapping. |
| 9 Settlement / NAV | [stage-9-settlement.md](stage-9-settlement.md) | Pass — one 15000¢ posting, no reply re-charge, cash flows to NAV, seam persists. |
| 10 Standing / reputation | [stage-10-standing.md](stage-10-standing.md) | Fail — no reputation read/update; no `agronomist`/`crop_consultant` counterparty. |
| 11 Observation / next tool | [stage-11-observation.md](stage-11-observation.md) | Partial — reply notice + pending alert exist; rich fields and concrete enabling tool absent. |
| 12 Information-source duality | [stage-12-duality.md](stage-12-duality.md) | Partial — `crop_consultant` priced 15000¢ with bias/conflict on `get_advice`; lag disagrees (1d vs 3d), no correction path. |
| 13 Profit / invariants / repeat | [stage-13-repeatability.md](stage-13-repeatability.md) | Partial — caps/invariants persist across ticks; no economic benefit and a permanent spray lockout. |

## Findings summary

See [findings-and-fixes.md](findings-and-fixes.md). Counts: **Critical 1, High 2, Medium 2, Low 5**.
