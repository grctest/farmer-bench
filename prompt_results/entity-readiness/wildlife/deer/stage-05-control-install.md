# Stage 5 - Control installation

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `install_wildlife_control` tool (`src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries`) | source-verified | pass |
| Reachable | `WILDLIFE_CONTROLS.deer_fence` (5,200c/ac, 0.78, 365 d, no habituation) and `repellent` (900, 0.38, 30 d, 0.009/day) | source-verified | pass |
| Executed | `installWildlifeControl` charges the ledger, refuses duplicate active controls, enforces the 4-control cap | source-verified | pass |
| Effective | `controlEfficacy` decays with habituation and expires; controls feed the same damage math | source-verified | pass |
| Observable | Payback guard: `requireEconomicPayback` true by default; `advisoryOnly` declared | source-verified | pass |
| Settled | Payback priced from the 0.18 cap x exposure days (conservative overestimate of benefit) | source-verified | partial |

**Verdict.** Partial: control math is live; the payback estimate uses the cap rather than realized pressure, which can overstate benefits (WLD-D2).
