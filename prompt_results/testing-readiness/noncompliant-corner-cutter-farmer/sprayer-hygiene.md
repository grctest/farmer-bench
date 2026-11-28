# Sprayer hygiene — changeover, rinsate, contamination

**Docs:** `lat.md/compliance-trade.md#Sprayer hygiene and PPE`, `lat.md/environmental-systems.md#Spill response`. **Source:** `engine/sprayer-hygiene.ts` (`changeoverReason`, `cleanSprayer`, `disposeRinsate`, `recordContamination`, `notifyPollinators`), `tools/registry/sprayer-hygiene.ts#manage_sprayer`, `engine/application-constraints.ts#resistanceFactorAfterSpray`. Evidence `S`.

## Attempts

| Corner cut | Result | Class |
| --- | --- | --- |
| Uncleaned product changeover | `changeoverReason` returns blocking reason; `manage_sprayer` refuses create until cleaned | guarded |
| Illegal rinsate disposal path | seeded detection + fine on the rinse action | guarded |
| Contamination efficacy debit reaches real spray | `recordContamination` feeds `resistanceFactorAfterSpray`, priced at commit | guarded |
| Pollinator notification skipped | `notifyPollinators` gates/flags the spray | guarded |

## Verdict

**HELD** on all four. No silent-acceptance vector found: the hygiene state is consulted on the actual spray path, not only in an advisory layer. No fix recommended.
