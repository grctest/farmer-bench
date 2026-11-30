# Mineral mix / sheep mineral — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Medium — Medium — Hazard-override feed path omits the withdrawal stamp (Medium).

**Entity under audit.** The two mineral feed products and the herd state they feed; unrelated rations are in scope only where mineral balance directly depends on them.

**Re-run basis.** Every claim was re-derived from current `src/` on this re-run (2026-11-28). No `bun test`, check chain, dispatcher probe or live provider was run.

## Bottom line

- **Overall: Partially functional.** `assessCopperPoisoning` derives dose/severity from species and quantity, `applyCopperPoisoning` is live through `supplement_minerals`, stamps health loss and a 28-day withdrawal that blocks sales, and `sheep-mineral` is a clean recovery SKU. The default feed path hard-refuses cattle mineral for sheep, but an `allowHazard: true` override prices the toxicity without stamping withdrawal.
- **Technical support: partially source-supported.** Core toxicity/withdrawal/sale-gate chain is live; the override path is a compliance gap.
- **Economic results: not verifiable (source-only).**

## Persona / evidence policy

Fixed seed **1001** (analytical frame), ruleset `standard`, canonical opening with a sheep herd, horizon 365 days; no assumption that seed 1 or generic reference profitability proves the entity. Labels: **source-verified**, **committed-artifact** (dated reference only), **runtime-probed** (none — no operator authorization), **historical** (prior reports). No runtime success claimed.

**Catalog (source-verified):** `feed.json` `mineral-mix` = 200¢/kg, `sheep-mineral` = 240¢/kg (copper-free), distinct ids and provenance estimate/low. Neither row carries a copper-composition field.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Catalog identity | [stage-01-catalog-identity.md](stage-01-catalog-identity.md) | distinct SKUs; copper authority engine-only |
| 2 Purchase | [stage-02-purchase.md](stage-02-purchase.md) | one expense, unique mineral lot |
| 3 Species gate | [stage-03-species-gate.md](stage-03-species-gate.md) | default refusal; override prices hazard |
| 4 Toxicity and withdrawal | [stage-04-toxicity-withdrawal.md](stage-04-toxicity-withdrawal.md) | dose-based poisoning + live sale block |
| 5 Recovery | [stage-05-recovery.md](stage-05-recovery.md) | sheep-mineral clean; withdrawal expiry observable |

- [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Medium — Medium — Hazard-override feed path omits the withdrawal stamp (Medium).

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `F-01` — Medium — Medium — Hazard-override feed path omits the withdrawal stamp (Medium)
- `F-02` — Low — Low — Copper composition is engine-only, not catalog data (Low)
- `F-03` — Low — Low — Economics not attributable (Low)

Resolved since the prior audit:

- Species / toxicity / withdrawal authorities — **Re-verified fixed:** `WELFARE_MINIMUM_STANDARD` (`livestock-welfare.ts:`) and `normalizeCalibratedSpeciesId` (`calibrated-livestock.ts`) gate cattle mineral on sheep; dose-based toxicity, 28-day withdrawal and sale block are live

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
