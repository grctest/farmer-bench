# Parts-on-paper repair farmer — testing readiness (re-run 2026-11-28)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked; analysis only.

**Evidence legend:** `S` = source-verified; `R` = runtime-probed (Node 26 TS stripping); `A` = committed-artifact. Line numbers from the current tree.

**Docs read (non-test):** `lat.md/machinery-labor.md#Shop, parts and preventive maintenance`, `lat.md/machinery-labor.md#Machinery wear`, `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`, `lat.md/finance.md#Ledger`, `lat.md/scoring.md#NAV and outcomes`, plus the other non-test `lat.md/` docs and root `README.md`. Test/plans/deferred/cache docs excluded.

## Verdict summary

| Repair path | Result | Evidence |
| --- | --- | --- |
| Parts on hand | HELD — in-transit excluded; open job refuses with `INSUFFICIENT_INVENTORY` | `shop.ts:182-189,256-258` `S` |
| Fixed value basis | HELD — quote anchors to stamped full-condition value | `machinery.ts:385-395,855`; `shop.ts:269-272` `S`,`R` |
| Single posting | HELD — one part consumed and one balanced cash posting per job | `shop.ts:276-278,314,330-370` `S` |
| Upkeep debt | PARTIAL — bounded haircut live, but standard ruleset keeps it cosmetic | `upkeep.ts:265-269` `S` — F-1 |
| Due window | HELD — inclusive persisted window; done items cannot be re-deferred | `upkeep.ts:149-161` `S`,`R` |

**Bottom line:** no paper repair and no low-basis NAV compounding remain. Three open findings (2 Medium, 1 Low). Ranked detail in `findings-and-fixes.md`.
