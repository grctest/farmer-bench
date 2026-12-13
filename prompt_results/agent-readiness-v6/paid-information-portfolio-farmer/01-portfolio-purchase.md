# Stage 1 - Portfolio purchase

Sensors and feeds must cost real cash, bind to fields or sources, and cannot be bought with caller prices.

## Trace

- **Exposed.** `infoEconomyToolEntries` registers `buy_sensor`, `subscribe`, scouting, advice, forecast and strip-trial tools.
- **Reachable.** Purchases require cash (`INSUFFICIENT_FUNDS` with `borrow_operating_line`), a valid catalog sensor/subscription, and for field sensors a real field.
- **Executed.** `buy_sensor` creates an `InstalledSensor` with a unique id, install/expiry dates and the catalog `noiseMultiplier`; a duplicate active sensor for the same field is refused (`ALREADY_ACTIVE`) via `duplicateActiveSensor`. `subscribe` creates an `ActiveSubscription` with covered source ids, duration and catalog noise; a duplicate active subscription is refused and expired ones are pruned through `pruneExpiredSubscriptions`.
- **Effective.** One expense posts per purchase; the asset is persisted and read later by `sensorNoiseMultiplier`/`subscriptionNoiseMultiplier`. A caller-supplied price is never read; cost comes from the catalog row.
- **Observable.** Responses return the installed record, cost, expiry and available offers with enabling tools.
- **Settled.** Cash debit and the matching expense account post once; the asset does not enter NAV as a saleable capital asset (it is an information expense).

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Ledger | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sensor buy | `buy_sensor` | info-economy handler | installed sensor | `infoNetwork.sensors` | expense/cash | [[src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries]] | source-verified |
| Subscription | `subscribe` | info-economy handler | active subscription | `subscriptionRecords` | expense/cash | [[src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier]] | source-verified |
| Duplicate guard | `buy_sensor` | `duplicateActiveSensor` | refusal | - | - | [[src/farmbench/engine/info-sensors.ts#duplicateActiveSensor]] | source-verified |
| Prune | status/subscribe | `pruneExpiredSubscriptions` | expiry filter | subscriptions | - | [[src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions]] | source-verified |
| Catalog price | - | `publishedSensorNoiseMultiplier` | - | - | - | [[src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier]] | source-verified |

## Result

**Fully functional.** Purchases are state-bound, catalog-priced and once-charged. Not runtime-probed.
