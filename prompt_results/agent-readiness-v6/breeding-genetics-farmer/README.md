# Breeding and genetics farmer (herd geneticist) - agent-readiness v6 re-audit

Persona: an agent whose edge is the gene pool - selecting matings by index under an inbreeding ceiling, timing breeding windows and gestation, and using synchronisation, timed AI and embryo transfer to lift herd quality.

Fixed setup for every claim: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm" (`buildStartingState`), horizon 365 days. No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**; claims are **source-verified**, **committed-artifact** or **historical**, as labeled.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** Breeding, gestation, calving, pregnancy checks, sync protocols, embryo transfer, genetics status and the sale gate are all registered and wired to real engine paths, and the Night passes advance gestation and resolve timed AI. The geneticist's decision surface is still broken in places: the provider schema for `manage_livestock action=breed` cannot express AI method, sire or semen; the timed-AI pass drops the chosen sire/semen; the embryo donor stamp is never cleared so later calves inherit it; and the genetic premium is applied at only one sale outlet.
- **Economic result: Not established.** No 365-day run was executed. One-season genetic gain is structurally limited (gestation 114-283 days plus age at first breeding), so most value is multi-year; protocol costs (26,000-38,000c), AI fees and a 250,000c embryo transfer are priced but their payback is unmeasured.

## Index

| Document | Scope |
| --- | --- |
| [01-orientation.md](./01-orientation.md) | Stage 1: orientation (`get_genetics`, `get_herd_status`, `get_advanced_reproduction_status`) |
| [02-mate-selection.md](./02-mate-selection.md) | Stage 2: mate selection and inbreeding ceiling |
| [03-breeding-windows.md](./03-breeding-windows.md) | Stage 3: natural/AI breed, pregnancy check, parturition |
| [04-assisted-reproduction.md](./04-assisted-reproduction.md) | Stage 4: sync protocols, timed AI, embryo transfer |
| [05-culling.md](./05-culling.md) | Stage 5: cull classes, sale outlets, processing |
| [06-ledger-bounds.md](./06-ledger-bounds.md) | Stage 6: genetics ledger cap, IDs, offspring records, paging |
| [07-profit.md](./07-profit.md) | Stage 7: costs, genetic gain inside 365 days, NAV |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](./verification.md) | Source map, evidence classes, limitations |

Finding counts (this re-audit): **Critical 0, High 2, Medium 6, Low 4**.

## Prior-audit state

F-BG-01 and F-BG-03 are preserved and re-verified as open. F-BG-02 is effectively resolved by the ledger/hypothetical split: caller candidate age/condition/inbreeding fields are parsed but the caller candidates are no longer passed to `selectMatings` (`registry-livestock-depth.ts:1008-1016`). BG-16 is confirmed resolved: `advancedReproductionAlerts` now returns `enablingTool: 'get_advanced_reproduction_status'` (`advanced-reproduction.ts:522`). BG-07 donor stamping exists but leaks (F-BG-09).
