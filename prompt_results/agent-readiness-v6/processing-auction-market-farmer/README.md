# The processing-and-auction-market farmer

Audit of `prompts/scenario-prompts/73-processing-auction-market-farmer.md`, re-derived from current source on 2026-12-29. Scope: cull-and-meat outlet routing (processor slots vs. live auction) over a 365-day season through the public tool surface. Breeding, feeding, health programmes and finished-goods processing are out of scope except where an outlet decision reads them.

## Verdict

**Fully functional (technical support).** Both Medium defects from the
2026-12-29 audit are implemented and verified by focused regression tests
(`tests/unit/agent-readiness-v6-processing-auction-farmer.test.ts`, 11 pass):

- **PA-01 implemented and verified** — `send_to_processing` reserves the slot
  against the requested pickup day (`processorBookedHead` +
  `withProcessorSlotBooking` on the pickup `(yearIndex, day)`), leaving today's
  capacity untouched; `get_processor_queue` publishes `bookedByPickupDay` and a
  same-day `processor_delivery` sees the future reservation.
- **PA-02 implemented and verified** — `sell_product` with
  `channel: 'processor'` or `schedulePickup: true` reserves the pickup-day slot
  through the same shared ledger and refuses an over-capacity day with
  `NO_DELIVERY_SLOT` without changing inventory, receivables or schedule.
- **Same-seam slot lifecycle** — `manage_pickup` moves the slot booking on
  reschedule (refusing a full destination day) and releases it on cancel; its
  public schema now admits its arguments; a Night missed pickup moves its
  reservation to the rescheduled day.
- Economic result: **not re-probed** — no fixed-seed 365-day dispatcher probe
  was executed, so persona profitability is not claimed. The arithmetic that
  would decide profitability remains source-verified only.

### Pre-remediation snapshot (2026-12-29 audit)

**Partially functional** — the outlet loop (orientation → processor → auction →
sale gates → weight advice → settlement → NAV) is wired end to end in current
source, but processor capacity is not reserved per pickup day and one processor
outlet (`sell_product channel=processor`) bypasses capacity entirely (PA-01, PA-02).

- Technical support: **supported with two Medium defects** — every named symbol resolves and has a live caller on the main path; `send_to_processing` future-day reservations are recorded against the current day, and `sell_product` processor pickups are never capacity-checked (`PA-01`, `PA-02`).
- Economic result: **not re-probed** — no fixed-seed 365-day dispatcher probe was authorised or executed, so persona profitability is not claimed. The arithmetic that would decide profitability is source-verified only.

## Evidence classes

The table below describes the original 2026-12-29 audit pass. The remediation
pass appended to `findings-and-fixes.md` and `verification.md` adds focused
`bun test` regression evidence for PA-01, PA-02 and the slot-ledger lifecycle.

| Class | Use in this pass |
|---|---|
| **source-verified** | All findings and trace rows below, read directly from current `src/` and `lat.md/` on 2026-12-29. |
| **committed-artifact** | Design intent only (`lat.md/` docs, `CHANGELOG.md`); never treated as proof of current behaviour. |
| **runtime-probed** | Original audit: none. Remediation: focused unit/dispatcher regression tests (11 pass, see `verification.md`), not a 365-day dispatcher probe. |
| **historical** | Prior audit notes supplied in the prompt; used only as leads and re-checked against source. |

Seed / ruleset / opening state / horizon: no 365-day runtime evidence was
produced, so no seed-bound persona profitability claim is made. Any future probe
for this persona must record seed, ruleset, opening scenario and 365-day horizon
explicitly.

## Report contents

- [01-orientation.md](01-orientation.md) — discovery via `get_observation`, `get_herd_status`, `get_processor_queue`, `get_livestock_movements`, `manage_markets action=weight`.
- [02-processor-path.md](02-processor-path.md) — `send_to_processing` and `manage_livestock action=processor_delivery`.
- [03-auction-path.md](03-auction-path.md) — `manage_livestock action=auction`.
- [04-sale-gates.md](04-sale-gates.md) — all-outlet gate parity, rollback, enabling tools.
- [05-weight-advice.md](05-weight-advice.md) — `manage_markets action=weight` aliases and `weightKg`.
- [06-settlement.md](06-settlement.md) — receivables, pickups, inventory lots, fees, ledger, NAV.
- [07-profit-and-repeatability.md](07-profit-and-repeatability.md) — second-cycle and terminal-state assessment.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios, plus the appended **Implementation status** section.
- [verification.md](verification.md) — anchor and caller verification matrix, plus the remediation command log.

## Method

- Read all non-test Markdown under `lat.md/` (excluding `tests/` and `.cache/`), root `README.md` and `CHANGELOG.md`; cross-checked every symbol against current source.
- Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night scheduler → observation → ledger/NAV → invariants.
- `plans/`, `deferred/`, `bun test`, the full check chain and a live model provider were not used in the original audit. No source, tests, catalogs, configuration or `lat.md/` files were modified by the audit.
- **Remediation (2026-12-31):** PA-01 and PA-02 were fixed in source, `manage_pickup`'s provider schema and slot-ledger lifecycle were repaired in the same seam, and focused regression tests were added. See the implementation status in `findings-and-fixes.md` and the command log in `verification.md`.
