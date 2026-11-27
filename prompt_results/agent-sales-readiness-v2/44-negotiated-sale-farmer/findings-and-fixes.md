# Findings and fixes — the negotiated sale farmer

Severity is relative to the narrow lens of this audit (not whole-farm profitability). Every row is either a source-verified file/symbol caller chain or an artifact-verified reference-year gap; no runtime result is claimed.

## Ranked findings

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | MEDIUM | No seed-1 artifact for negotiation settlement or band rejection | scripted-year-baseline.json; scripted.ts |
| F-02 | LOW | `settle_negotiated_sale` has no per-tool provider schema entry | advanced-systems.ts:538; input-schema-fallbacks.json |
| F-03 | INFO | Requested caller-price/band probe blocked (EIO) | README Probe note |
| F-04 | INFO | Hidden reservation and redaction verified statically, not at runtime | advanced-systems-negotiation.ts:30; negotiation.ts:181-217 |

## Detailed fixes

### F-01 (MEDIUM) — No reference-year negotiation evidence

**Evidence:** None of the 12 baseline scenarios opens or settles a negotiation and `scripted.ts` never calls a negotiation tool.

**Fix:** Add a `negotiated_sale` scenario with several offer rounds, an in-band settlement, and a caller `priceCents` override attempt; assert cash delta and rejection code.

### F-02 (LOW) — Thin provider schema for settlement tool

**Evidence:** `settle_negotiated_sale` is absent from `input-schema-fallbacks.json`; `schemaWithExtraArgs` (`advanced-systems.ts:538`) falls back to `COMMON_TOOL_ARG_KEYS`.

**Fix:** Add a per-tool fallback entry with `sessionId`, `lotId`, `quantity`, `priceCents`.

### F-03 (INFO) — Runtime probe unavailable

**Evidence:** CLI attempts aborted with EIO before any tool call.

**Fix:** Re-run on a clean mount and record the cash delta and out-of-band rejection.

### F-04 (INFO) — Redaction verified in source only

**Evidence:** `advanced-systems-negotiation.ts:30` exposes only the agreed price; `negotiation.ts:181-217` computes the reservation internally.

**Fix:** Confirm via a seed-1 status read that no reservation field is present in the returned session.

---

Back to [README](README.md)
