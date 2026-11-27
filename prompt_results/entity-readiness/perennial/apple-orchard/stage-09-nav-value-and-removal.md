# Stage 9 — NAV, value and removal (`apple`)

**Stage verdict: Partially functional.** Value arithmetic and single-posting removal are correct; the documented age-based salvage claim is false and cash exceeds the carried NAV after wear.

## Evidence matrix

| Claim | Class | Source symbol / location | Result |
|---|---|---|---|
| `perennialBlockValueCents = max(1, round(acres × establishmentCostCentsPerAcre × costFactor))` | S | `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents:174–187` | pass |
| Block structure contributes to `computeNav` | S | `src/farmbench/engine/scoring.ts#structureNavBasisCents:273`, `#structureWriteDownCents:282`, structures bucket `:551`, total `:667` | pass |
| Structure is "undepreciated" | CA/S conflict | `lat.md/plan-prompts.md:29` says undepreciated; `src/farmbench/engine/finance/household-night.ts#structuresWearNight:14–31` decays every structure 0.5/30 days | **fail P-04** |
| `removeBlock` removes exactly `PERENNIAL-<fieldId>` | S | `src/farmbench/engine/perennial-blocks.ts:599–621` | pass |
| `removeBlock` credits `salvageValueCents` once | S | `src/farmbench/engine/perennial-blocks.ts:588–612`; second call returns `NO_PERENNIAL_BLOCK` at `:583` | pass |
| Salvage is age-based | S | `removeBlock:588–592` calls `perennialBlockValueCents`, which has no age or condition term; tool description `registry/perennial-blocks.ts:236` claims "age-based salvage" | **fail P-04** |
| Salvage equals the NAV basis actually carried | S | `applyStructureConditionWrite` (`machinery.ts:433–445`) lowers `resaleValueCents` with condition; removal still credits full profile cost | **fail P-04** |

## Full trace

- **Tool/action** — `remove_perennial_block` (order 150.7, `field_work`, `M/A/E`), `fieldId|field_id`; read-only `get_perennial_status` reports `salvageValueCents`.
- **Registration/availability** — one entry; no prerequisite; handler forwards to `removeBlock`.
- **Handler** — `registry/perennial-blocks.ts:237–244`; rejection preserves state.
- **Engine mutation** — `removeBlock` clears `field.perennialBlock`, filters the one structure by `blockStructureId`, posts `cash` debit / `equipment` credit for the full profile-based salvage, and recomputes cash from the ledger. No lot is consumed.
- **Scheduler/Night** — `structuresWearNight` mutates every structure's condition and recomputes resale monthly, so a block carried for multiple years has a decayed NAV basis while salvage stays fixed at the original cost.
- **Observation** — `get_perennial_status` reports `salvageValueCents` computed from the profile, not from the decayed structure; the agent sees the same misleading basis.
- **Ledger/NAV** — removal posts one balanced pair; because salvage is full cost while NAV carried `resaleValueCents`, removal can inject cash above the removed NAV (economic inconsistency, P-04).
- **Invariants** — structure uniqueness (`invariants.ts:1011`) and ledger cash equality hold after removal.

Stale structures are correctly removed, and a repeated removal is non-destructive. The material defect is documentation plus valuation basis, not double posting.
