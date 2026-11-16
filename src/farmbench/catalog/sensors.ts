/** Loads and validates purchasable sensor, station, probe and monitor definitions. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type SensorCatalog, SensorCatalogSchema } from './schemas.ts';
import { validateCatalogValue } from './validate.ts';

// @lat: [[catalog-domains#Catalog domains#Water, sensors, and contracts]]
/** Loads the bundled sensor catalog used by the information-economy stream. */
export async function loadSensorCatalog(): Promise<SensorCatalog> {
  const dir = fileURLToPath(new URL('./data/sensors/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'sensors.json')).json();
  return parseSensorCatalog(catalog);
}

/** Validates raw sensor data and returns its typed catalog representation. */
export function parseSensorCatalog(value: unknown): SensorCatalog {
  const catalog = validateCatalogValue<SensorCatalog>(
    SensorCatalogSchema,
    value,
    'sensor catalog',
  );
  const ids = new Set<string>();
  for (const [index, sensor] of catalog.sensors.entries()) {
    if (ids.has(sensor.id)) {
      throw new TypeError(
        `sensors.sensors[${index}].id duplicates "${sensor.id}"`,
      );
    }
    ids.add(sensor.id);
  }
  return catalog;
}
