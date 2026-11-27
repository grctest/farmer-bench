# Findings and fixes — the direct channel farmer

Severity is relative to the narrow lens of this audit (not whole-farm profitability). Every row is either a source-verified file/symbol caller chain or an artifact-verified reference-year gap; no runtime result is claimed.

## Ranked findings

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | MEDIUM | No seed-1 reference scenario proves premium-net-of-labour settlement | scripted-year-baseline.json; scripted.ts |
| F-02 | LOW | CERTIFICATION_REQUIRED omits enablingTool | market-channels.ts:439-446 |
| F-03 | LOW | All direct-channel catalog rows are estimate/low provenance | markets.json:54-163 |
| F-04 | INFO | Runtime probe blocked by mount EIO | CLI attempts in README Probe note |

## Detailed fixes

### F-01 (MEDIUM) — No reference-year direct-channel evidence

**Evidence:** The 12 baseline scenarios contain no direct/CSA/food-hub sale and `scripted.ts` never calls `sell_direct`; the cash chain at `market-channels.ts:928-998` is source-verified only.

**Fix:** Add a `direct_channel_sale` scenario asserting cash delta = settled premium − `directLabourCostCents`; include an over-capacity rejection and a certification-gated `food_hub` attempt.

### F-02 (LOW) — Certification rejection lacks enabling tool

**Evidence:** `market-channels.ts:439-446` returns `required` only, whereas other gate rejections include `enablingTool` (`:353-382`).

**Fix:** Add `enablingTool: 'apply_certification'` plus the certification id to the rejection data.

### F-03 (LOW) — Provisional channel economics

**Evidence:** Every direct-channel row in `markets.json:54-163` is `provenance.estimate/low`; premium, capacity and labour bands are unverified estimates.

**Fix:** Calibrate the published bands against a documented source and upgrade provenance, or label the uncertainty in the tool description.

### F-04 (INFO) — Runtime probe unavailable

**Evidence:** CLI attempts aborted with EIO before any tool call.

**Fix:** Re-run on a clean mount to obtain a fixed-seed cash-delta probe.

---

Back to [README](README.md)
