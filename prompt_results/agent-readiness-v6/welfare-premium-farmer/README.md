# Welfare-premium farmer (welfare-certified seller) - agent-readiness v6 re-audit

Persona: an agent whose edge is the premium - meeting welfare standards, stocking humanely, transporting gently and documenting husbandry so every sale earns the top band.

Fixed setup for every claim: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm" (`buildStartingState`), horizon 365 days. No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**; claims are **source-verified**, **committed-artifact** or **historical**, as labeled.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** The welfare loop is live: `get_welfare_report` derives per-herd and farm scores from persisted state, the same score drives the price multiplier, housing kinds feed the score, care ledgers and neglect flow into it, stocking density has real condition/mortality penalties in the Night tick, transport welfare prices shrink and mortality on sale, the processor applies a hard welfare floor, and the sale gate is shared. Material defects remain: a herd below the buyer minimum still sells at 0.9-1.0 on non-processor outlets, the auction does not record a transport welfare violation that the other outlets do, and caller-declared transport condition/hours price the sale with no distance-derived authority.
- **Economic result: Not established.** No 365-day run was executed; the premium ceiling is 8% (`WELFARE_MAX_PREMIUM`) while the cost of welfare inputs (housing, bedding, care, pasture) is not measured against it here.

## Index

| Document | Scope |
| --- | --- |
| [01-orientation.md](./01-orientation.md) | Stage 1: welfare orientation reads |
| [02-care-ledgers.md](./02-care-ledgers.md) | Stage 2: care tasks, standing duties, neglect |
| [03-housing-stocking.md](./03-housing-stocking.md) | Stage 3: housing, pasture and stocking |
| [04-husbandry.md](./04-husbandry.md) | Stage 4: calving, procedures, shearing |
| [05-transport.md](./05-transport.md) | Stage 5: transport welfare across outlets |
| [06-premium-settlement.md](./06-premium-settlement.md) | Stage 6: multipliers, floors and settlement |
| [07-profit.md](./07-profit.md) | Stage 7: profit and repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | Source map, evidence classes, limitations |

Finding counts (this re-audit): **Critical 0, High 0, Medium 4, Low 2**.

## Prior-audit state

WP-03 (a local `PROCESSOR_WELFARE_MINIMUM` duplicating the canonical floor) is **resolved**: `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD` (`livestock-processing.ts:481`, imported from `livestock-welfare.ts`/`livestock-constants.ts`). WP-01 (care feed inventory-backed) is confirmed in current source: `husbandry_task` feed requires a real kg ration lot (`animal-care.ts:544-580`).
