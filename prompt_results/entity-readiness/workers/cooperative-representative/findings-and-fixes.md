# Findings and fixes — The Prairie Growers Co-op representative

### CR-01 (Medium) — Co-op premium is gated by the buyer band, not the published neighbour band

`deliver_to_coop` applies the catalog 2% premium only when `getBuyerStanding(state, COOP_DELIVERY_BUYER_ID).band === "trusted"` (`tools/registry/community.ts:534-542`). A member with high `neighbour-coop` standing but a blended `coop_contract` score below 85 receives no premium. The two stores are mirrored (`:102-114`) but not numerically identical, so "standing changes premium" holds only in the top band.

- **Fix:** Resolve the premium from one documented authority (published buyer band thresholds, or `communityStandingBand(neighbour.standing)`) and publish that threshold in observations.
- **Positive regression:** With `coop_contract` score 90 and a conforming lot, `deliver_to_coop` reports `premiumPct=2` and cash 2% above the graded quote.
- **Negative regression:** With score 84 on the same lot the premium is 0 and the line explains the threshold; caller-supplied `premium` remains ignored.

### CR-02 (Medium) — Community authority defaults to owner when `actingAs` is omitted

The community tool helper defaults `actingAs` to `ORG_OWNER_ID` when the caller omits it (`tools/registry/community.ts:184-191`), so an unattributed call is treated as owner action. The `canSupervise` branch only runs for a volunteer non-owner id.

- **Fix:** Have the dispatcher pass the authenticated operator id and reject calls that omit it with `NO_AUTHORITY` + `enablingTool: delegate_work_order`.
- **Positive regression:** A call with explicit `actingAs=ORG_OWNER_ID` and a valid delivery settles and posts one ledger entry.
- **Negative regression:** A call omitting `actingAs` and one with an unauthorised id both return `NO_AUTHORITY` with no inventory/cash/standing change.

