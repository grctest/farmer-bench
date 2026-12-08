# Cow farmer (dairy / beef cattle) — agentic readiness audit

Narrow-strategy audit of FarmBench for an AI agent running a cattle-only enterprise (dairy and/or beef) through the public tool surface over a 365-day season.

## Overall verdict

**Partially functional.**

Original verdict -> enhanced verdict: **Partially functional -> Partially functional.**

### Enhancement pass

Re-verified against current source: **3 confirmed, 1 corrected (COW-A scope),
0 invalidated, 0 new**. COW-B stays High only under the compliance model that
requires a synthetic-N threshold; the source comment and `lat.md` document the
disable as intentional. COW-A's alert/lactation mismatch is confirmed, but the
claim that no notice exists for 60 days is corrected: the Night tick emits a
`DRY_OFF` notice at day 245.

- **Technical support:** Cattle operations are broadly implemented: dairy yield/cooling (`engine/dairy-operations.ts`), breeding/gestation (`engine/livestock-breeding.ts`), advanced reproduction, herd-health programmes, manure application/storage with setback and winter gates, and unified sale gates. Two correctness/compliance gaps remain (COW-A, COW-B), so the loop is not fully settled.
- **Economic viability:** **Not verifiable.** No fixed-seed dairy- or beef-only margin exists (historically COW-01); the published mixed reference is not persona evidence. Runtime is **not re-probed**.

## Index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | `stage-01-orientation.md` | Partially functional |
| 2 Acquisition | `stage-02-acquisition.md` | Partially functional |
| 3 Reproduction | `stage-03-reproduction.md` | Partially functional |
| 4 Feeding and health | `stage-04-feeding-health.md` | Partially functional |
| 5 Milk/growth | `stage-05-milk-growth.md` | Partially functional |
| 6 Manure and compliance | `stage-06-manure-compliance.md` | Partially functional (compliance gap) |
| 7 Sale | `stage-07-sale.md` | Partially functional |
| 8 Profit | `stage-08-profit.md` | Not verifiable |

Findings: `findings-and-fixes.md`. Verification record: `verification.md`.

## Fixed evidence setup

Seed 42, current ruleset (`realism_v1`, `individual` detail), livestock detail `individual` (the only mode `resolveRunConfig` selects; `--livestock-detail cohort|individual` is described in the prompt but the CLI exposes no switch per `lat.md/livestock.md:21`), opening scenario "standard diversified farm", horizon 365 days. Runtime "not re-probed".
