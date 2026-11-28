# Goose pressure — findings and fixes (re-verified 2026-11-28)

Scope: only `goose` and its controls. Every claim was re-derived from current source at HEAD `b22a8a34`; evidence labels are **source-verified** unless stated. No dispatcher probe was run, so no runtime success is claimed. Severity follows the prompt rubric.

## WLD-goose-09 — High — OPEN — `enforcePayback` absent from both tool schemas

**Current source:** the install handler reads `input['enforcePayback']` and forwards `{ requireEconomicPayback: ... }` (`tools/registry/wildlife.ts:122`, added in commit `d65e9624`, 2026-11-28 — **committed-artifact**). The tool has no hand-written `inputSchema`, so `TOOL_REGISTRY` assigns closed generated `inputSchema`/`validationInputSchema` (`tools/registry.ts:587-630`). The per-tool key table for `install_wildlife_control` in `tools/input-schema-fallbacks.json` lists `controlId`/`control_id`/`fieldId`/`field_id` but not `enforcePayback`; the shared `all` set and `CROSSFIX_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts:82-97`) also omit it. `validateToolArgs` uses the closed schema (`runner/tool-validation.ts:54`), so a call with `enforcePayback` fails `VALIDATION_ERROR` before the handler.
**Fix:** add `enforcePayback` to `TOOL_ARG_KEYS_BY_NAME.install_wildlife_control` (or `CROSSFIX_HANDLER_ARG_KEYS`) and `BOOLEAN_TOOL_ARGS` in `src/farmbench/tools/input-schema-fallbacks.ts`, then regenerate `tools/input-schema-fallbacks.json` and the closed schemas.
**Positive regression:** a below-threshold install with `enforcePayback: true` passes validation and returns `BELOW_ECONOMIC_THRESHOLD` with unchanged cash/ledger.
**Negative regression:** an above-threshold install with the flag posts the catalog cost once and returns `economicPayback: true`.

## WLD-goose-02 — High — OPEN — stale seasonal-pressure formula

**Current source:** `wildlife.ts:216-222` draws `uniform(seed,'wildlife',clock.day,phase,index)` × `max(0,1−|day−120|/90)`, rounded to 2 dp; non-host crops give 0, and the inline comment rejects a 0.25 baseline. `lat.md/precision-agronomy.md:69-71` documents this. The prompt's `0.25+0.75×…` would fabricate out-of-season geese.
**Fix:** correct the prompt/docs; do not change the engine.
**Positive regression:** a planted host field at day 120 yields the seeded draw rounded to 2 dp, reproducible for a fixed seed.
**Negative regression:** outside the band (day ≥210 or non-host crop) the species value is 0 and the scout publishes zeros.

## WLD-goose-05 — Medium — PARTIALLY FIXED — payback advisory by default

**Current source:** `requireEconomicPayback` is opt-in (`wildlife.ts:562-565`) and enforced only when `=== true` (`:607-609`); results carry `economicPaybackAdvisoryOnly: ... !== true` (`:658`). The dispatcher now forwards the flag (`tools/registry/wildlife.ts:122`, commit `d65e9624`) — resolving the prior "never set" claim — but the default remains advisory and the flag is schema-blocked (WLD-goose-09).
**Fix:** after the schema fix, default enforcement on in the public handler or surface a prominent advisory notice.
**Positive regression:** enforced below-threshold install refuses with unchanged cash/ledger.
**Negative regression:** unenforced below-threshold install posts cost and reports advisory-only (documented behavior).

## WLD-goose-07 — Low — OPEN — prompt active-days window stale

**Current source:** `WILDLIFE_PROFILES.goose` has `vulnerableFromDay = 0`, `vulnerableToDay = 150` (`wildlife.ts:44-45`); the prompt claims "active days 0–45". `wildlifeVulnerableOnDay` uses these verbatim (`:417-423`).
**Fix:** update the prompt/derived docs to 0–150, or recalibrate the profile deliberately.
**Positive regression:** damage applies through day 150 inside the profile window.
**Negative regression:** day 151+ never applies goose damage even if a noisy sighting persists.

## WLD-goose-01 — Medium — OPEN — stale damage cap

**Current source:** `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (`wildlife.ts:147`, sum of per-species bands 0.185); prompt says 0.4.
**Fix:** update prompt/docs to 0.18 or recalibrate with a documented per-species change.
**Positive regression:** stacked unprotected pressure floors the factor at 0.82.
**Negative regression:** no single field factor below 0.82 is producible.

## WLD-goose-03 — Medium — OPEN — two economic thresholds

**Current source:** damage path uses 10-day exposure + cheapest control (`wildlife.ts:386,445-455`) → goose ≈ 0.079 (`900/(100000×0.30×0.38)`). Decision path uses `min(120,150−0)=120` exposure (`:319-337`) → repellent 0.024, bird_netting `3400/(100000×1×0.7)=0.049` — values published by tools (`tools/registry/wildlife.ts:179-193,654-657`).
**Fix:** share one exposure authority between the two call sites.
**Positive regression:** status threshold equals the pressure where damage first applies.
**Negative regression:** no pressure band remains where the tool says "payback" but damage is zero.

## WLD-goose-04 — Medium — OPEN — per-acre benefit vs acre-scaled cost

**Current source:** install charges `field.acres × costCentsPerAcre` (`wildlife.ts:593-596`), decision reports `netBenefitCentsPerAcre` (`:338-342`, echoed at `:654-657`).
**Fix:** scale decision loss/benefit by field acres in the tool result, or label the advisory explicitly with a total companion.
**Positive regression:** a 40-acre install reports total benefit comparable to the 40× cost.
**Negative regression:** a large-field install no longer shows positive advisory net benefit while total cash cost exceeds total avoided loss.

## WLD-goose-06 — Low — OPEN — observation caps are module constants

**Current source:** 12 records (`wildlife.ts:135`), 30-day max age (`:141`), 4 controls (`:132`) are module constants; only age filtering is state-derived (`:684-688,465-480`).
**Fix:** reword the prompt to "module-bounded with state-age filtering".
**Positive regression:** age-filtered records never exceed 12.
**Negative regression:** a 13th fresh record returns `RECORD_CAP_EXCEEDED`.

## WLD-goose-08 — Low — OPEN — all-zero scout opens the damage seam

**Current source:** `recordWildlifeObservation` always creates `field.wildlife` (`wildlife.ts:698-705`) even for all-zero values; damage remains gated by planted stand/window (`:435-442,412-424`).
**Fix:** skip seam creation on all-zero observations or document the opt-in.
**Positive regression:** a scout on a planted host field activates damage.
**Negative regression:** a scout on fallow/out-of-season ground leaves no hidden-pressure seam.

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WLD-goose-09 | High | OPEN — schema gap blocks enforcement flag |
| WLD-goose-02 | High | OPEN — prompt formula stale |
| WLD-goose-05 | Medium | PARTIALLY FIXED — dispatcher forwards flag; default advisory |
| WLD-goose-07 | Low | OPEN — prompt window 0–45 vs source 0–150 |
| WLD-goose-01 | Medium | OPEN — stale 0.4 cap |
| WLD-goose-03 | Medium | OPEN — divergent thresholds |
| WLD-goose-04 | Medium | OPEN — unit mismatch |
| WLD-goose-06 | Low | OPEN — cap wording drift |
| WLD-goose-08 | Low | OPEN — all-zero seam side effect |

## Previously reported, now resolved

| Prior ID | Prior claim | Resolution | Evidence |
|---|---|---|---|
| WLD-goose-05 (High) | dispatcher never sets `requireEconomicPayback`, so payback can never be enforced | **Partially fixed**: handler now forwards `enforcePayback` | commit `d65e9624` (2026-11-28), `tools/registry/wildlife.ts:122` — committed-artifact; residual gaps re-rated WLD-goose-05/WLD-goose-09 |
