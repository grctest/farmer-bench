# Consequence audit - weeding and stone removal

Source-first audit of the consequences of skipped, delayed, mistimed or poorly
executed stone picking and mechanical/inter-row weeding in the current
FarmBench tree. Runtime was **not** re-probed: no probe was authorized, and no
tests, lint, typecheck, `lat check`, full checks or live providers were run.

## Scope

Primary assets (catalog equipment ids):

- `stone_picker` - operation `stone_pick`; T1 tractor mount, 75 hp required,
  2.4 m, 3 ac/h, 1,500,000c new / 787,500c used / 33,750c per month lease,
  0-day lead.
- `mechanical_weeder` - operation `weed`; T1 tractor mount, 75 hp required,
  6.1 m, 900,000c / 472,500c / 20,250c.
- `row_hoe` - operation `weed`; T1 tractor mount, 75 hp required, 6.1 m,
  400,000c / 210,000c / 9,000c.

None of the three is in `starting_fleet`. The opening fleet does contain
`utility_tractor_75` (75 hp), so the compatible power unit exists at opening
(`src/farmbench/catalog/data/equipment.json`, `starting_fleet`).

Coupling paths only: field `F-001` stone load and weed seedbank, the combine and
headers, storage/drying, buyers, lenders and NAV. Crop quality, pests, tillage,
storage and markets are traced as coupling, not as the subject.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeat seeds `2`, `3` declared, not executed |
| Ruleset | `standard` declared; the repository has one ruleset, resolving `realism_v1` |
| Opening scenario | canonical `standard` (`F-001`, 40 leased acres, 75 hp tractor in fleet) |
| Observability | `full` |
| Livestock detail | `herd` declared; the single mode resolves `individual` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for multi-season seedbank claims (source-derived, not executed) |

## Evidence classes

- **source-verified** - read in current `src/farmbench/**` (all findings).
- **committed-artifact** - read in the committed knowledge base (`lat.md/**`,
  `README.md`, `CHANGELOG.md`) or committed reference documentation.
- **runtime-probed** - none. No probe was authorized or run.
- **historical** - prior `prompt_results/` text, used only as a lead.

A helper, constant, notice or schema with no live caller is not treated as an
implemented consequence. Several anchors named by the prompt are exactly that,
and are reported as such below.

## Overall verdict

**Partially functional.**

### Technical support - partial

The work paths and the core consequence chain are real and source-verified:
weed and stone passes mutate persisted field state; the Night agronomy pass
grows the weed seedbank; harvest prices stone dockage, rock ingestion and
condition loss; machinery wear, breakdown, fire and repair settle through the
ledger; and NAV prices stone load and compaction.

The gaps are maintenance and path-parity gaps: no calibration kind or
calibration settlement exists for any of the three implements; implement
fouling is computed but never consumed and `clean_implement` refuses weeder and
stone picker; the machine-spill chain has no live producer; zone-scoped
weed/stone orders bypass the whole-field injury, resistance and compaction
settlement; and `stone_pick` is not gated on owning or attaching a stone
picker at all.

### Economic support - partial

The weed ladder is priced and charged at Night: weeder 800c/ac, hoe 1,400c/ac,
herbicide 2,800c/ac (`WEED_TOOL_ECONOMICS`; `weedCompletionCharges` ->
`settleAgronomyCharges`). Repair and resale are bounded by one full-condition
basis, and a repair cannot mint NAV. But the stone-pick capital gate is
bypassable: a bare 75 hp tractor can complete `stone_pick`, avoiding the
1,500,000c purchase (or 33,750c/month lease) while working at the default
6 m / 6 kph plan instead of the picker's 2.4 m / 3 ac/h. No contractor service
exists for weed or stone removal, so chemical treatment is the only priced
alternative to a re-pass.

## Highest-severity findings

1. **High - F-13-04**: `stone_pick` runs on a bare tractor with no stone picker
   owned or attached (`machineCapabilityVerdict` mounted set excludes
   `stone_pick`; `resolveMachineBinding` only requires a tractor implement for
   `till`/`roll`; the completion branch removes a stone class unconditionally).
2. **Medium - F-13-01**: no applicable calibration kind or calibration
   settlement for `weeder`/`stone_picker` (prior finding, still open).
3. **Medium - F-13-05**: zone-scoped `weed`/`stone_pick` commits bypass the
   whole-field settlement (flat 0.5 seedbank multiplier; no resistance, injury,
   trample or wet/frozen compaction).
4. **Medium - F-13-06**: implement fouling has no consumer and `clean_implement`
   refuses weeder/stone picker despite the tool description claiming settlement
   reads a clean implement.
5. **Medium - F-13-07**: `recordMachineSpill` has no live caller, so the
   documented contain/clean/settle spill chain is unreachable from any public
   tool.

## Caveats

- No runtime evidence: verdicts are source-derived. Exact opening stone load
  and seedbank trajectories are seeded and were not executed.
- The 730-day seedbank claim is source-derived from persistence and absence of
  any reset writer; it was not run.
- Off-farm/neighbour spread is explicitly out of scope in the engine
  (`OFF_FARM_SPREAD_SCOPE`, `offFarmSpreadPolicy`); cross-field spread is
  reachable only after acquiring a second field.
- The previous report in this folder is historical. Its F-13-01/F-13-03 remain
  open; its F-13-02 is superseded for the stone picker by F-13-04; its matrix
  claim that fouling refuses and that spill cleanup works is not supported by
  current source.
