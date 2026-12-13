# Apiary-to-orchard pollination-grade farmer - agent-readiness v6 audit

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Orchard bearing status: a freshly established apple block (`bearingAgeYears: 4`) cannot bear inside the horizon; an established block from the opening state is required. No dispatcher probe was authorized, so runtime behavior is **not re-probed**; claims are **source-verified** against current `src/farmbench`.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** Contract offer, deposit, placement attribution, bloom-overlap accounting, pollination factor at both flowering and harvest, apiary fee dock and once-keyed settlement are implemented. The fruit-grade leg of a bloom-spray breach is missing, and a fresh perennial block cannot complete a bearing cycle in one season.
- **Economic viability: Not established.** No fixed-seed 365-day run was executed.

Finding counts: Critical 0, High 0, Medium 2, Low 0.

## Index

| Document | Scope |
| --- | --- |
| [01-contract.md](./01-contract.md) | Stage 1: offer window, hive count, reservation, booking fee |
| [02-placement.md](./02-placement.md) | Stage 2: rentedHivesForField and placement factor |
| [03-bloom-overlap.md](./03-bloom-overlap.md) | Stage 3: pollination sensitivity/factor at flowering and harvest |
| [04-spray-breach.md](./04-spray-breach.md) | Stage 4: contractBloomSpray consequences |
| [05-settlement.md](./05-settlement.md) | Stage 5: lot grade, apiary fee, NAV |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings, fixes, regression scenarios |
| [verification.md](./verification.md) | Verified/not verified, queries, environment |

## Prior-audit state

The prompt's guard says the apiary booking-fee/contract seams are resolved and graded-lot NAV has a single authority at `computeNav`. Current source confirms both: `rentedHivesForField` and `contractBloomSpray` are live, and the booking deposit is once-keyed. F106-01 and F106-02 are re-derived below.
