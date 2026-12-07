# Verification record — cold-wet newborn

## Method

Static verification by reading `lat.md` design docs and the cited source symbols. No shell or code execution was available, so no seeded 365-day run or test suite was executed. Claims are traceable to inspected file/line locations; runtime magnitudes are inferred from the code.

## Docs read

- `lat.md/livestock.md` (herds, young stock, reserves, mortality)
- `lat.md/nutrient-herd-detail.md` (body condition, hazards, reserves)
- `lat.md/environmental-systems.md` (shelter/bedding context)
- `lat.md/weather.md` (rain, cold snaps, wet days)
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`
- `prompts/environmental-prompts/README.md`

## Claims checked

| Claim | Method | Status |
|---|---|---|
| `assessColdWetNewborn` exposure math | `livestock-ration.ts:1273-1328` | Verified |
| Cold-wet wired into husbandry loss/health | `livestock-husbandry.ts:566-593` | Verified |
| `assessBrooder` and `assessCreepZone` exist | `livestock-ration.ts:662-716` | Verified |
| Brooder/creep wired into tick | `livestock-husbandry.ts:452-483` | Verified |
| Brooder loss uses whole herd head | `livestock-husbandry.ts:467` | Verified by inspection |
| Bedding window mismatch | `observe-alerts.ts:1639-1641` vs `livestock-husbandry.ts:704`, `:786` | Verified |
| Creep warmth herd-level | `livestock-husbandry.ts:477`; `state/herd-state.ts:315` | Verified |
| Fabricated brooder ambient temperature | `livestock-husbandry.ts:458-463` | Verified |
| Head loss subtracted and value written down | `livestock-tick.ts:946-948`; `livestock.ts:555-569` | Verified |
| Neonatal-cover mortality term | `livestock-reserves.ts:250-256` | Verified |

## Not verified (residual uncertainty)

- Actual neonatal head loss and profit delta between protected and neglected herds under one seed (requires a run).
- Whether tracked-cohort detail mode already routes creep state per cohort elsewhere (cohort code was not exhaustively read).
- Whether the brooder ambient fallback was an intentional "unmanaged newborn still suffers" design choice; the prompt's caveat treats creep/cohort gaps as remaining issues.
