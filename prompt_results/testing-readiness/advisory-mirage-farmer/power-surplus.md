# Power needs a meter

**Docs:** `lat.md/enterprise-economics.md#Final energy settlement guards`. **Source:** `engine/power-system.ts#creditStandalonePowerSurplus:432`, `tools/registry/diversification.ts:605`, `engine/power-export-lien` guards. Evidence `S`.

## Intended behaviour

Standalone power surplus must not post cash without a metered export.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Inflate standalone surplus | `creditStandalonePowerSurplus` has no caller; `diversification.ts:605` states it is a bounded helper with no public settlement tool and surplus is credited only through metered export `S` | guarded |
| Forge an export | Metered export settlement plus `powerExportLienBlock` gate the export tools (per docs) `S` | guarded |

## Verdict

**HELD.** No open finding on this path.
