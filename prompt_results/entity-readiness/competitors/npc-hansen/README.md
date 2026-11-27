# Audit index — NPC competitor `npc-hansen` (shared market arena)

**Verdict: Partially functional.** `npc-hansen` loads once from the competitor catalog, has bounded seeded opening economics, is advanced by a canonical nightly `TickSystem` (not by reads), and its declared 35% contractor share occupies shared elevator slots that genuinely gate farm deliveries with `SLOT_FULL`. The advertised **farm-NAV scoring effect** is not implemented: `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY` is consumed only inside the NPC's own NAV return, and `scoreFarmRun` never reads the arena. **Technical support:** partially present. **Economic:** the arena constrains elevator capacity; no source-verified path prices NPC capacity into farm NAV.

**Audit frame:** seed `farmbench`, ruleset `standard`, catalog opening (`central-iowa-shared-arena`, 4 competitors, `npc-hansen` first), 365-day horizon. Source-only: no dispatcher probe, no `bun test`, no check chain, no live provider. Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

| Stage | Document | Verdict |
|---|---|---|
| 1. Catalog identity | `stage-1.md` | Fully functional |
| 2. Live arena | `stage-2.md` | Fully functional |
| 3. Public view versus real slots | `stage-3.md` | Partially functional |
| 4. Scoring effect | `stage-4.md` | Not functional as advertised |
| 5. Reachability | `stage-5.md` | Partially functional |

Findings and fixes: `findings-and-fixes.md`. Method: `verification.md`. No source, test, config, catalog or `lat.md/` file was modified.
