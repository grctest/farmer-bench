# Stage 5 - Control installation

Question: does `install_wildlife_control` charge the published cost, enforce the cap, habituation and duration, and genuinely suppress goose in the same damage math?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | control catalogue with targets/cost/efficacy | `src/farmbench/engine/wildlife.ts:96-133` (`WILDLIFE_CONTROLS`), `:173-191` (`wildlifeControlCatalogue`) | source-verified | pass |
| Exposed | goose-targeting controls exist | `wildlife.ts:106-114` (`bird_netting` targets crow+goose), `:115-123` (`repellent` targets deer+rabbit+goose) | source-verified | pass |
| Reachable | public tool registered once, phase M/A/E | `src/farmbench/tools/registry/wildlife.ts:112-158`; `src/farmbench/tools/registry.ts:155`; no prerequisite domain | source-verified | pass |
| Executed | duplicate active control refused before posting | `src/farmbench/engine/wildlife.ts:683-688` (`DUPLICATE_CONTROL`) | source-verified | pass |
| Executed | four-active-control cap | `wildlife.ts:139,689-691` (`RECORD_CAP_EXCEEDED`) | source-verified | pass |
| Executed | cost = acres x catalogue rate, cash checked, ledger posted | `wildlife.ts:692-698,723-735`, cash from ledger `:751-754` | source-verified | pass |
| Effective | efficacy decays with habituation and expires | `wildlife.ts:274-293` (`controlEfficacy`) | source-verified | pass |
| Effective | suppression enters the damage path | `wildlife.ts:412-431,526` | source-verified | pass |
| Durable | records persist on field state, checked by invariants | `src/farmbench/engine/state/field-state.ts:345-364`; `src/farmbench/engine/state/invariants-extra.ts:549-578` | source-verified | pass |

## Trace

`installWildlifeControl` resolves the field and profile, filters the field's controls to those still active, refuses a duplicate id and a fifth active record, prices `max(1, round(acres x costCentsPerAcre))`, refuses insufficient cash, then posts `crop_protection` debit / `cash` credit and persists `[...activeControls, newRecord]` with a globally unique `WC-*` id (`uniquePrefixedId`). `controlEfficacy` computes elapsed days from `installedYearIndex/installedDay`, returns 0 past `persistenceDays`, and subtracts `elapsed x habituationPerDay` from the profile efficacy. `wildlifeDamageRemainingForSpecies` takes the best single remaining fraction among targeting controls (never stacks below the strongest).

For goose: `bird_netting` is 3,400 c/acre, 0.70 efficacy, 120-day persistence, 0.0005/day habituation; `repellent` is 900 c/acre, 0.38 efficacy, 30-day persistence, 0.009/day habituation (efficacy reaches ~0.11 at expiry). Expired controls are dropped from the persisted list the next time any control is installed (`:683-685`), so expiry is lazy but bounded.

There is no Night pass for wildlife controls: duration and habituation are derived from the clock at read time, so nothing has to run for them to expire. This is intentional and works across the year boundary because elapsed days use `(yearIndex difference) x 365`.

## Verdict

Controls: **fully functional** technically. Economics are covered in stage 8.
