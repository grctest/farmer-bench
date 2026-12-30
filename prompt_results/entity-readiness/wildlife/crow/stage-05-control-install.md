# 5. Control installation

## Verdict

**Fully functional** technically (charge, duplicate, habituation, duration, suppression all live); the paid-for benefit is economically overstated (WLD-CROW-01).

## Evidence matrix

| Claim | Finding | Source | Evidence class |
|---|---|---|---|
| Crow control | `bird_netting` targets `crow`+`goose`, 3,400 c/acre, 0.7 efficacy, 120-day persistence, 0.0005 habituation/day | `wildlife.ts#WILDLIFE_CONTROLS` (:131–168) | source-verified |
| Published cost | `costCents = max(1, round(acres × costCentsPerAcre))` | `wildlife.ts:776–779` | source-verified |
| Cash gate | `cash < cost` → `INSUFFICIENT_FUNDS` before any post | `wildlife.ts:780–782` | source-verified |
| Duplicate | active-only duplicate check → `DUPLICATE_CONTROL` | `wildlife.ts:766–771` | source-verified |
| Cap | `controls.length >= 4` → `RECORD_CAP_EXCEEDED` | `wildlife.ts:772–774` | source-verified |
| Unique id | `uniquePrefixedId('WC', taken)` over all fields | `wildlife.ts:798–802` | source-verified |
| Ledger | balanced debit `crop_protection` / credit `cash`, cash refreshed via `accountBalanceCents` | `wildlife.ts:803–829` | source-verified |
| Suppression in damage math | `wildlifeDamageRemainingForSpecies` → `1 − efficacy` (best single control, never stacked) | `wildlife.ts:501–526`, used at `wildlife.ts:612` | source-verified |
| Habituation | `efficacy − elapsed × habituationPerDay`, 3-dp rounding | `wildlife.ts#controlEfficacy` (:363–386) | source-verified |
| Duration | `0` efficacy once `elapsed > persistenceDays` | `wildlife.ts:377` | source-verified |
| Expiry recycling | expired controls are filtered out and re-installable; cap counts active only | `wildlife.ts:764–766` | source-verified |
| Status read | `wildlifeControlStatus` exposes decayed efficacy, elapsed, days remaining, habituation, expired | `wildlife.ts:322–348` | source-verified |
| Cap unreachable | four products, duplicate rejection, cap checked after dedupe ⇒ `RECORD_CAP_EXCEEDED` cannot fire | arithmetic | source-verified |

## Trace

- **Exposed**: `install_wildlife_control` (one entry, `field_work`, `M/A/E`), schema via `schemaWithExtraArgs` with `advisoryOnly`.
- **Reachable**: phase-gated only; requires a field id and a `controlId` in `WILDLIFE_CONTROLS`.
- **Executed**: `installWildlifeControl` validates the field, product, duplicate, cap and cash; then the payback gate; then posts and mutates `field.wildlife.controls` and `state.finance.cashCents`.
- **Effective**: `wildlifeFieldFactor` multiplies crow damage by `1 − efficacy`, so a 0.7 netting cuts the daily damage to 30% of untreated.
- **Observable**: `get_wildlife_status` and the alert projection surface each control's efficacy, days remaining and expiry.
- **Settled**: cash and NAV both decrease by the cost through the balanced ledger posting; no receivables or inventory.
- **Durable / repeatable**: `(yearIndex − installedYearIndex) × 365 + day − installedDay` survives the year boundary; a second season re-derives the same pressure curve.

## Findings

- **WLD-CROW-06 (Low)**: `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` is advertised in the observation but unreachable.
- **WLD-CROW-08 (Low)**: the `INSUFFICIENT_FUNDS` payload from `install_wildlife_control` carries only `{fieldId, controlId}` — no `enablingTool` (e.g. `borrow_operating_line`) and no `requiredCents`/`cashCents`, unlike `scout_wildlife`.
- **WLD-CROW-10 (Low)**: `enforcePayback` is declared in the schema and accepted but never read.
