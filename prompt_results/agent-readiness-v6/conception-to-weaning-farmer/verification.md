# Verification — conception-to-weaning (90)

## Constraints honoured

No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers.
Tools: `read`, `glob`, `grep`, `lat_locate`, `write` only. **Runtime not
re-probed.** Claims labelled source-verified (SV), source-derived arithmetic,
committed-artifact, historical. Writes only under
`prompt_results/agent-readiness-v6/conception-to-weaning-farmer/`.

## Documents read

Prompt 90 (full §§1–6 + footer); root `README.md`, `CHANGELOG.md`;
`lat.md/` §1 glob enumeration (59 direct files, tests/cache excluded), focus
reads: `livestock-systems.md` (Genetics and breeding, Nutrition and growth,
Welfare and husbandry, Movement/processing/reportables, Advanced
reproduction), `livestock.md`, `nutrient-herd-detail.md`,
`community-welfare.md`, `finance.md`, `finance-night.md`, `scoring.md`,
`invariants.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`
leads. `lat locate` sample queries returned no sections; direct reads used.
Not read: `plans/`, `deferred/`, prior audits.

## Symbol / caller checks (grep-verified)

Registry: `TOOL_REGISTRY` etc. (`registry.ts:584,745,771,837`); livestock-only
set (`:732-742`). Breeding: `breedLivestock` (`registry-livestock-husbandry.ts:230+`;
gestationDays ignored `:240-247`, readiness `:315-367`, AI `:427-512`, natural
`:514-549`, forecast row `:551-565`), `assistBirthLivestock:751-914`
(window/method/fees/skill read directly), `parturitionLivestock:1440-1550`.
Conception/timed AI: `conceptionProbability` (`livestock-ration.ts:547`),
`SYNC_PROTOCOLS`/`scheduleSyncProtocol` (`advanced-reproduction.ts:48,158`).
Gestation/calving: `BREEDING_WINDOWS` (`livestock-breeding.ts:42-47`),
`advanceGestation:67`, `advanceHerdGestation:239` (+`gestationLossProbability:342`,
`thiConceptionPenalty:329`), Night caller `livestock-tick.ts:775-781`,
dystocia `livestock-tick.ts:952-984` + `dystociaAtCalving`
(`livestock-husbandry.ts:635`) + `damSideDystociaRisk` (`care.ts:794`).
Neonatal: `COLOSTRUM_WINDOW_DAYS=2`, `colostrumStatus:351`,
`colostrumMortalityInputs:372`, `giveColostrum:431`,
`recordHerdBirth:407` (callers: assist `:855`, parturition `:1509`, tick
`:1798` — read directly), `dailyMortality` (`livestock-reserves.ts:196`;
caller `livestock-tick-helpers.ts:426`), `mortalityCheck`
(`livestock.ts:175-185`; grep = definition + comment only — C-01).
Growth/wean: `weanEligibility` (`livestock-growth.ts:251`), mins `:230-236`.
Sale parity: `livestockSaleGate` (`livestock-sale-gate.ts:405`) grep callers
in registry-livestock, -sales ×2, -depth ×2, markets (`send_to_processing
:1248`, herd-pick `:1230-1240` read directly), animal-care. Observation:
`calvingDue` (`observe-views.ts:2521-2540`), due alerts
(`observe-alerts.ts:1762-1774`), cleanup (`livestock.ts:686-698`).
Durability: `assertLivestock` (`invariants-livestock.ts:299`, hub
`invariants.ts:100,153`).

## Arithmetic (source-derived)

Cow 283+180=463 > 365; ewe 147+90=237; sow 114+21=135. Assist window final
7d vs due alert ≤14d ⇒ warning precedes window. Colostrum: 2L/calf, window
≤2d, newborns = round(litres/2) on new birth day only.

## Provenance & limits

No executed evidence; seed 1/single-ruleset/default-opening/365-day only in
proposals. Opening-herd bred/newborn state was not probed and is not assumed
(C-03 is conditioned on a fresh breeding). Reference losses in `README.md:3`
are committed-artifact about the scripted driver. Source-only limits apply:
dispatcher success, seeded-draw outcomes, and profitability are not claimed.
Fixes are proposals for the operator's check chain (not run here).
