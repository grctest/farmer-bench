# Chicken farmer (layers / broilers) — agentic readiness audit

Narrow-strategy audit of FarmBench for an AI agent running a poultry-only enterprise through the public tool surface over a 365-day season.

## Overall verdict

**Partially functional -> Partially functional** (verdict unchanged).

- **Technical support:** The poultry surface is real and wired: one provider-visible `manage_poultry` tool, a live owner-only Night caller chain (`labor-system` → `advanceHatcheryNight`/`advanceLayerProgramNight`), persisted per-herd `poultryCycle`, invariants, and observation/next-action feeds. Core-loop defects remain in the opt-in path (see CHK-A/CHK-B/CHK-C), so a poultry-only run is not end-to-end correct.
- **Economic viability:** **Not verifiable** from this source-only audit. No fixed-seed layer/broiler-only margin exists (historically tracked as CHK-01); the published mixed reference driver is not persona evidence. Runtime is **not re-probed**.

Enhancement pass: CHK-A, CHK-B, CHK-C and CHK-D were all re-confirmed against current source; one new Low finding was added (NEW-01: several actionable poultry alerts omit the structured `enablingTool`). Counts: **4 confirmed / 0 corrected / 0 invalidated / 1 new**. Runtime not re-probed.

## Index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | `stage-01-orientation.md` | Partially functional |
| 2 Acquisition | `stage-02-acquisition.md` | Partially functional |
| 3 Setup | `stage-03-setup.md` | Not functional (register path) |
| 4 Daily care | `stage-04-daily-care.md` | Partially functional |
| 5 Health and breeding | `stage-05-health-breeding.md` | Not fully verified |
| 6 Production | `stage-06-production.md` | Not functional (register path) |
| 7 Harvest and sale | `stage-07-harvest-sale.md` | Partially functional |
| 8 Profit | `stage-08-profit.md` | Not verifiable |

Findings: `findings-and-fixes.md`. Verification record: `verification.md`.

## Fixed evidence setup

Seed 42, current ruleset (`realism_v1`, `individual` detail per `resolveRunConfig`), opening scenario "standard diversified farm", horizon 365 days. Runtime "not re-probed" (no dispatcher probe authorized; no model provider run).
