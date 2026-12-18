# Consequence audit — pumpkin (`pumpkin`)

Scope: the `pumpkin` stand (plant May 10–Jun 10, optimum May 15–30; 1,100 GDD at 10/32 °C; `pollination_dependent` with `pollination_effect: strong`; date-range harvest Oct 1–20; 25,000 lb/ac ceiling at 4 ¢/lb), one adjacent field stand, the specialty/direct buyers `processor`, `food_hub`, `direct_csa` (plus the `fresh_pumpkin` specialty programme), and the produce holding store. This audit covers only pumpkin and its direct coupling paths.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730-day horizon for every year-boundary claim |
| Realism variant | single realism mode (zones/grid on); `realism_v1` only where zone/grid frost or humidity seams matter |
| Runtime probing | **Not re-probed.** No probe was authorized. No tests, lint, typecheck, `lat check`, full checks or live providers were run. |

Repository identity: branch `main` at commit `4c62961e38f42ee96f835bfa86c49eb29e50672b` with a dirty working tree (the source read is the working tree, not only the commit). Opening state: field `F-001`, 40 leased acres (`home_place_40`, soil class B, catalog rent 22,500 ¢/ac at the 0.12 starting-lease factor), opening cash 10,000,000 ¢, operating line 5,000,000 ¢, six structures totalling 6,500,000 ¢ catalog resale, a starting fleet with 17,800,000 ¢ catalog resale, 308,000 ¢ opening inventory, one 60-head layer herd, an empty apiary and no contracts. The exact scored opening NAV is an engine computation and is not restated here; the components above are the static catalog basis.

## Evidence classes

- **source-verified** — read directly in current `src/farmbench/**` (file/symbol cited per claim).
- **committed-artifact** — catalog JSON, `lat.md` design docs, `CHANGELOG.md`, prior `prompt_results/`.
- **runtime-probed** — none in this audit.
- **historical** — prior audit text, used only as a lead.

A helper, constant, profile string or notice without a live caller is not counted as an implemented consequence.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The core pumpkin chain exists and is live: catalog identity and seeding, planting-window slopes and the 12 °C seedbed gate, frost kill and named frost fruit-injury, Night produce-holding decay with an explicit 10 °C chilling share, grade haircuts at every outlet, contract-gated sale, settlement postings and NAV. The gaps are in the joins: no catalog machine can be bound to a pumpkin harvest in the default zoned run (F-00), the hand-pick crew requirement is enforced only on a path the default zoned field does not take (F-02), produce holding conditions are caller-recorded (F-03), frost injury at harvest has a 14-day memory (F-05), pollination is applied at two different gates/day bases (F-04), and the produce rot grade is not recognised by the unsound-lot gate (F-06).
- **Economic result: Partially functional.** A contracted pumpkin crop is profitable on a source-derived budget (roughly $425–$723/ac commodity gross at 4 ¢/lb plus a 1 ¢/lb programme premium, against ~$63/ac seed, ~$120/ac hand harvest, ~$27/ac lease and hive capital), and grade haircuts do reduce cash. But the `fresh_pumpkin` premium is paid even to chilled/rotted lots and its documents are unverified strings, the hand-harvest cost can be avoided, and an uncontracted lot has no sale outlet at all (pumpkin is a strict contract crop), so the lot can be stranded in decaying holding.

## Coverage caveats

- No probe was authorized, so every statement is source-derived or a committed artifact. The two-season and year-boundary claims are reasoned from persisted-state writers, not executed.
- Opening NAV, realized yields, market closes and cumulative quality are not execution results. The budget in `gate-10-repeatable-and-economical.md` is arithmetic over catalog constants with labeled assumptions.
- The pumpkin stand on the opening field is zoned (two strips). Whole-field and zoned paths were both traced; where they differ it is called out.
- `lat.md` documents read in full for this audit: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `crops.md`, `crop-operations.md`, `marketing-channels.md`, `finance.md`, `scheduler.md`. Other top-level docs were consulted by grep only.
- Prior `prompt_results/consequences/crops/pumpkin/` reports are historical leads only; `findings-and-fixes.md` records each one as resolved or still open.

## Deliverables

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`
