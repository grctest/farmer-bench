# Stage 5 — Task assignment, review and delegation

**Verdict: Mostly functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `deliver_to_coop` validates lot/counterparty/quantity/standing | `src/farmbench/tools/registry/community.ts:379-458` | source-verified |
| `WRONG_COUNTERPARTY` guard | `src/farmbench/tools/registry/community.ts:429-438` | source-verified |
| `normalizeToolArgKeys` | `src/farmbench/tools/registry-types.ts:325` | source-verified |
| Owner authority helper | `src/farmbench/tools/registry/community.ts:184-191` | source-verified |

## Complete trace

- Lot must be bushel units with sufficient quantity; membership required; standing/blacklist/sale/moisture/capacity gates precede mutation.
- Every guard returns the unchanged incoming state with a specific code.
- Caller premium/price are ignored; alias keys normalise through the dispatcher.

## §3 specific checks

- Rejected delivery moves no cash, equity or inventory.
- Explicit authority enforcement is partial (CR-02).

## Findings raised here

- CR-02 (Medium)
