# Verification - local CSA

## Method

Source-first audit of the current tree (`src/farmbench/engine/certifications.ts`, catalog JSON):

- Catalog row: 0 years, 12% premium, 800c/acre, 1 record, 10% audit, 9 crop ids.
- `resolveCertificationSale` (line 965) filters `local_csa` by `certificationOutletMatches(definition, outletCertification ?? outletRequiresCertification)` (helper at line 512), so the premium is paid only on certification-requiring outlets.
- Shared records gate, audit draw, Night audit, suspend/reinstate pipeline.

## Not verified

- Any runtime outcome or profitability (no probe).

## Enhancement pass

Re-verified against current source only; no runtime probe (seed 42, current ruleset, "standard diversified farm", 365-day horizon not re-run).

- Outlet restriction re-confirmed: `resolveCertificationSale` filters `local_csa` through `certificationOutletMatches` (`src/farmbench/engine/certifications.ts:992-1000`), helper at `:512-519`; the catalog channel `food_hub` declares `requires_certification: "local_csa"` (`src/farmbench/catalog/data/markets/markets.json:171`) and `sell_direct` forwards it (`src/farmbench/tools/registry/market-channels.ts:1089-1091`). The cited line 512 in the README is correct.
- Catalog row re-read: 0 years, 12% premium, 800c/acre, 1 record, 10% audit, 9 crop ids (`certifications.json:89-109`). Unchanged.
- Records gate (`certifications.ts:522-553`), Night audit wiring (`src/farmbench/engine/finance/lending-night.ts:145-157`), suspension/reinstatement (`certifications.ts:856-878`, `src/farmbench/tools/registry/compliance.ts:1008-1104`). Confirmed.
- NEW-01: proration at `certifications.ts:258-263` with `saleUnits: quantity` at `market-channels.ts:1088`.
- NEW-02: boolean fallback at `certifications.ts:516-518`; no production caller passes a bare boolean today.
- The report's verdict was corrected from "Fully functional technically" to "Partially functional" on the strength of NEW-01/NEW-02; the outlet-matching claim itself was not invalidated.

Queries used (read/grep only): `outletRequiresCertification`, `outletCertification`, `resolveCertificationSale(`, `certificationPremiumPct`, `certificationOutletMatches`, `requires_certification`; direct reads of `certifications.ts`, `market-channels.ts:1050-1130`, `markets.json:140-190`, `certifications.json`, `lat.md/compliance-trade.md`.

Evidence-class summary: every material claim in this pass is source-verified; runtime not re-probed. Counts: confirmed 0, corrected 0, invalidated 1, new 2.
