# Capacity rebind — agent-readiness audit (re-run)

**Lens:** buying machines or hiring crew actually rebinds dispatch slots.
**Persona:** an AI agent on a fixed-seed (`--seed 1`) 365-day season reads capacity,
buys a machine or hires crew through the public tool surface, then re-runs the same
phases to see whether more work orders dispatch and settle in the same window.

## Verdict

**READY on the central guarantee; GAPS in observability and helper liveness.**
The suspected dead seam (capacity frozen from `DEFAULT_CAPACITY_RESOURCES` at
session creation) is **not present** in this checkout: `capacityResourcesForState`
is recomputed from live state on every scheduler tick and on every tool invocation,
and `DEFAULT_CAPACITY_RESOURCES` supplies no crew or truck slot. The out-of-service
truck phantom-slot defect recorded in the prior audit is **fixed**. What remains is
an agent-perception problem: the computed "binding truth" (`dispatchSlots`,
`governingConstraint`) and per-asset/per-delivery attribution are not on the public
tool/observation wire, and the reserve can still be caller-pinned.

**Runtime behavior was not re-probed** (no fixed-seed dispatcher probe was run, per
operator constraint). Every finding below is grounded in static file/symbol
evidence with an explicit live-caller chain.

## Stage documents

| # | Stage | Document | Headline | Verdict |
|---|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_action_capacity` + observation publish raw slots and reserves. | WORKS-WITH-GAPS |
| 2 | Baseline capacity | [02-baseline-capacity.md](02-baseline-capacity.md) | Crew/machines/trucks derived from payroll and the serviceable fleet each call. | WORKS |
| 3 | Phase capacity | [03-phase-capacity.md](03-phase-capacity.md) | Hours = window × resources, recomputed per phase with one shared reserve. | WORKS |
| 4 | Capacity purchase | [04-capacity-purchase.md](04-capacity-purchase.md) | Purchase tools persist to the exact arrays capacity reads; delivery gates the slot. | WORKS-WITH-GAPS |
| 5 | Rebinding | [05-rebinding.md](05-rebinding.md) | No snapshot: each tick/call re-derives; a purchase is visible the same tick. | WORKS |
| 6 | Default fallback | [06-default-fallback.md](06-default-fallback.md) | `base` supplies only unset fields; truck floor defect is fixed. | WORKS |
| 7 | Throughput check | [07-throughput-check.md](07-throughput-check.md) | `availableSlotsFor` gates real dispatch, but no dispatched/settled funnel is exposed. | WORKS-WITH-GAPS |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Slots are observable; no paired ±machine artifact and no throughput history. | WORKS-WITH-GAPS |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings,
exact file/symbol fixes, and the **Resolved since prior audit** section.

## Evidence labels

- **source-verified** — read in this checkout for this re-run.
- **committed-artifact** — committed doc/artifact (`docs/reference/...`).
- **runtime-probed** — none (fixed-seed dispatcher probe skipped by operator order).
- **historical** — prior report in this folder, treated only as a lead.

## Scope guardrails applied

Farmer home life, succession, marketing and crop-quality tech trees were not
audited except where capacity directly gates them. The only question asked was
whether capacity growth is live, observable and correctly rebound into dispatch.
