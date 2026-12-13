# Stage 6 - Per-domain seam matrix

Prompt stage 6: for `farm`, `livestock`, `apiary`, `bees`, `machinery`,
`storage`, `manure` and `aquaculture`, record which have a validator, an
opportunity and a night effect.

Definitions: *validator* = a check reached from `assertStateInvariants`
(`state/invariants.ts:122-211`); *opportunity* = a lever in
`PROFIT_OPPORTUNITIES` whose availability keys on that domain
(`profit-opportunities.ts:20-370`, `507-660`); *night effect* = a night-only
settlement or automation reachable on a live tick (`runNightAutomations`,
`automation.ts:498-...`, or a domain system's own night pass).

| Domain | Validator | Opportunity | Night effect | Verdict |
|---|---|---|---|---|
| `farm` | yes - core hub (`invariants.ts:122-211`) | yes - `crop`, `plan`, `tax`, ... | yes - irrigation/frost/security automations (`automation-profiles.ts:65-177`) | covered |
| `livestock` | yes - `assertLivestock` et al. (`invariants.ts:155-202`) | yes - `herd`, `dairy`, `poultry`, `wool`, `health`, `livestock_processing`, `graze_cover_crop` | yes - feeder, milker, scraper, ventilation, egg collector (`automation-profiles.ts:65-177`) | covered |
| `apiary` | yes - colonies (`invariants-livestock.ts:377-430`), contracts (`invariants.ts:159`), seams (`invariants-foundation.ts:46`) | yes - `bees`, `pollination_contract` (`557-558`) | **no** - no rule kind or asset (`advanced-systems-state.ts:374-381`); apiary system has no night branch (`bees.ts:1174`) | **gap (night)** |
| `bees` | apiary validator (no separate state) | yes - `bees` | **no** (same as apiary) | **gap (night) + no capability row** |
| `machinery` | yes - machine seams (`invariants-foundation.ts:279-330`), install seam (`invariants.ts:133`), assignments | yes - `bootstrap_machine` | domain night pass yes - maintenance, lay-up, exposure, leases, spills (`machinery-system.ts` night branches); no automation rule kind | covered with caveat |
| `storage` | yes - storage quality (`invariants-sensing-marketing-water.ts:164-170`), assignments, structures, scheduled items | yes - `storage` (`store_root_crop`) | yes - grain dryer controller automation; nightly stored-quality pass (`agronomy.ts:2148-2155`) | covered |
| `manure` | yes - storage, mass conservation, MMP, application records (`invariants.ts:190-193`, `560-620`) | **no** - no manure/MMP lever | yes - `advanceManureStorageNight` (`finance-system.ts:198`), waste night (`lending-night.ts:171`) | **gap (opportunity)** |
| `aquaculture` | yes - fish ponds (`invariants-extra.ts:206-244`) | yes - `pond` (`610-611`) | night pass yes - `advanceAquacultureNight` (`animal-enterprises.ts:807-812`); no automation rule | covered with caveat |

## Summary

- All eight domains have a validator.
- Two domains have no opportunity keyed on them: `manure` (and `bees` shares apiary's).
- `apiary`/`bees` have no night effect at all; `aquaculture`, `machinery` and
  `manure` have a domain night pass but no standing automation rule.
- `farm` and `bees` have no capability rows (`active-domains.ts:49-108`).

## Fix

- Add apiary/aquaculture automation assets or document the limit (AD-01).
- Add a manure opportunity (AD-04).
- Add the missing capability rows (AD-02).
