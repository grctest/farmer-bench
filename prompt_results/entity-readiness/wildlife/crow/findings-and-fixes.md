# Crow pressure — findings and fixes (re-verified 2026-11-28)

Scope: only `crow` and its controls. Claims re-derived from current source at HEAD `b22a8a34`; evidence labels are **source-verified** unless stated. No dispatcher probe was run. Severity follows the prompt rubric.

## WLD-crow-09 — High — OPEN — `enforcePayback` absent from both tool schemas

**Current source:** install handler reads `input['enforcePayback']` and forwards `{ requireEconomicPayback: ... }` (`tools/registry/wildlife.ts:122`, commit `d65e9624`, 2026-11-28 — **committed-artifact**). The tool has no hand-written schema, so `TOOL_REGISTRY` assigns closed generated `inputSchema`/`validationInputSchema` (`tools/registry.ts:587-630`). `install_wildlife_control` per-tool keys in `tools/input-schema-fallbacks.json` include `controlId`/`control_id`/`fieldId`/`field_id` but not `enforcePayback`; `all` and `CROSSFIX_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts:82-97`) also omit it. `validateToolArgs` (`runner/tool-validation.ts:54`) would reject the flag before the handler.
**Fix:** add `enforcePayback` to `TOOL_ARG_KEYS_BY_NAME.install_wildlife_control` (or `CROSSFIX_HANDLER_ARG_KEYS`) and `BOOLEAN_TOOL_ARGS` in `src/farmbench/tools/input-schema-fallbacks.ts`; regenerate `tools/input-schema-fallbacks.json`.
**Positive regression:** enforced below-threshold install returns `BELOW_ECONOMIC_THRESHOLD` with unchanged cash/ledger.
**Negative regression:** enforced above-threshold install posts cost once and returns `economicPayback: true`.

## WLD-crow-02 — High — OPEN — stale seasonal-pressure formula

**Current source:** `wildlife.ts:216-222` = `round(uniform(seed,'wildlife',day,phase,index) × max(0,1−|day−200|/100) × 100)/100`; host gating at `:202,212-215`; comment at `:218-219` rejects a 0.25 baseline. `lat.md/precision-agronomy.md:69-71` documents this.
**Fix:** correct prompt/docs; do not change the engine.
**Positive regression:** planted host field at day 200 yields the seeded draw rounded to 2 dp.
**Negative regression:** outside the band the species value is 0 and the scout publishes zeros.

## WLD-crow-07 — Low — OPEN — prompt active-days window stale

**Current source:** `WILDLIFE_PROFILES.crow` has `vulnerableFromDay = 40`, `vulnerableToDay = 260` (`wildlife.ts:54-55`); prompt claims "active days 40–140". `wildlifeVulnerableOnDay` uses these verbatim (`:417-423`).
**Fix:** update prompt/docs to 40–260, or recalibrate the profile deliberately.
**Positive regression:** damage applies through day 260 inside the window.
**Negative regression:** day 261+ never applies crow damage even with a persistent noisy sighting.

## WLD-crow-05 — Medium — PARTIALLY FIXED — payback advisory by default

**Current source:** `requireEconomicPayback` opt-in (`wildlife.ts:562-565`), enforced only when true (`:607-609`), result carries `economicPaybackAdvisoryOnly` (`:658`). Dispatcher now forwards the flag (`tools/registry/wildlife.ts:122`, commit `d65e9624`), resolving the prior "never set" claim; default remains advisory and flag is schema-blocked (WLD-crow-09).
**Fix:** after the schema fix, default enforcement on in the public handler or surface a prominent advisory notice.
**Positive regression:** enforced below-threshold install refuses with unchanged cash/ledger.
**Negative regression:** unenforced below-threshold install posts cost and reports advisory-only.

## WLD-crow-01 — Medium — OPEN — stale damage cap

**Current source:** `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (`wildlife.ts:147`, per-species sum 0.185); prompt says 0.4.
**Fix:** update prompt/docs to 0.18 or recalibrate with documented per-species change.
**Positive regression:** stacked pressure floors factor at 0.82.
**Negative regression:** no factor below 0.82 producible.

## WLD-crow-03 — Medium — OPEN — two economic thresholds

**Current source:** damage path 10-day exposure + cheapest targeting control (`wildlife.ts:386,445-455`) → crow ≈ 0.194 (`3400/(100000×0.25×0.7)`). Decision path `min(120,260−40)=120` exposure (`:319-337`) → bird_netting `3400/(100000×1×0.7)=0.049`; published by tools (`tools/registry/wildlife.ts:179-193,654-657`).
**Fix:** share one exposure authority between both call sites.
**Positive regression:** status threshold equals the pressure where damage first applies.
**Negative regression:** no band remains where the tool says "payback" but damage is zero.

## WLD-crow-04 — Medium — OPEN — per-acre benefit vs acre-scaled cost

**Current source:** install charges `field.acres × costCentsPerAcre` (`wildlife.ts:593-596`); decision reports `netBenefitCentsPerAcre` (`:338-342`, echoed `:654-657`).
**Fix:** scale decision loss/benefit by acres in the tool result or label advisory with a total companion.
**Positive regression:** 40-acre install reports total benefit comparable to 40× cost.
**Negative regression:** large-field install no longer shows positive advisory while total cost exceeds avoided loss.

## WLD-crow-06 — Low — OPEN — observation caps are module constants

**Current source:** 12 (`:135`), 30 days (`:141`), 4 controls (`:132`) are module constants; state only adds age filtering (`:684-688,465-480`).
**Fix:** reword prompt to "module-bounded with state-age filtering".
**Positive regression:** age-filtered records never exceed 12.
**Negative regression:** 13th fresh record returns `RECORD_CAP_EXCEEDED`.

## WLD-crow-08 — Low — OPEN — all-zero scout opens the damage seam

**Current source:** `recordWildlifeObservation` always creates the seam (`:698-705`) even for all-zero values; damage still gated by planted stand/window (`:435-442,412-424`).
**Fix:** skip seam creation on all-zero observations or document the opt-in.
**Positive regression:** scout on planted host field activates damage.
**Negative regression:** scout on fallow/out-of-season ground leaves no seam.

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WLD-crow-09 | High | OPEN — schema gap blocks enforcement flag |
| WLD-crow-02 | High | OPEN — prompt formula stale |
| WLD-crow-05 | Medium | PARTIALLY FIXED — dispatcher forwards flag; default advisory |
| WLD-crow-07 | Low | OPEN — prompt window 40–140 vs source 40–260 |
| WLD-crow-01 | Medium | OPEN — stale 0.4 cap |
| WLD-crow-03 | Medium | OPEN — divergent thresholds |
| WLD-crow-04 | Medium | OPEN — unit mismatch |
| WLD-crow-06 | Low | OPEN — cap wording drift |
| WLD-crow-08 | Low | OPEN — all-zero seam side effect |

## Previously reported, now resolved

| Prior ID | Prior claim | Resolution | Evidence |
|---|---|---|---|
| WLD-crow-05 (High) | dispatcher never sets `requireEconomicPayback`, so payback can never be enforced | **Partially fixed**: handler now forwards `enforcePayback` | commit `d65e9624` (2026-11-28), `tools/registry/wildlife.ts:122` — committed-artifact; residual gaps re-rated WLD-crow-05/WLD-crow-09 |
