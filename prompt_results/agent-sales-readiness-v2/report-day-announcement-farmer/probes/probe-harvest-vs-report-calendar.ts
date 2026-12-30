/**
 * Fixed-seed (1) probe: is there any saleable crop inventory on the four fixed
 * report days in a 365-day season? Compares MARKET_REPORTS against the crop
 * catalog harvest windows and the opening inventory.
 * Run: bun prompt_results/agent-sales-readiness-v2/report-day-announcement-farmer/probes/probe-harvest-vs-report-calendar.ts
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { MARKET_REPORTS } from '../../../../src/farmbench/engine/market-rhythm.ts';

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function dayOfYear(month: number, day: number): number {
  let total = day;
  for (let index = 0; index < month - 1; index += 1) {
    total += DAYS_IN_MONTH[index] ?? 0;
  }
  return total;
}

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1' });

const cropAlias: Record<string, string> = {
  corn: 'corn',
  soybean: 'soybean',
  wheat: 'winter_wheat',
  cattle: 'cattle',
  hog: 'hog',
};

const reportRows = MARKET_REPORTS.map((report) => {
  const crops = report.crops.map((marketCropId) => {
    const catalogId = cropAlias[marketCropId] ?? marketCropId;
    const crop = catalog.crops.crops.find((row) => row.id === catalogId);
    const harvest = crop?.harvest;
    if (harvest === undefined || harvest.kind !== 'date_range') {
      return {
        marketCropId,
        catalogId,
        harvest: null,
        reportBeforeHarvest: true,
        reportInsideHarvest: false,
        firstYearReachable: false,
      };
    }
    const startDay = dayOfYear(harvest.window.start.month, harvest.window.start.day);
    const endDay = dayOfYear(harvest.window.end.month, harvest.window.end.day);
    const yearOffset = harvest.year_offset ?? 0;
    return {
      marketCropId,
      catalogId,
      harvest: { startDay, endDay, yearOffset },
      reportBeforeHarvest: report.day < startDay,
      reportInsideHarvest: report.day >= startDay && report.day <= endDay,
      firstYearReachable:
        yearOffset === 0 && report.day >= startDay && report.day <= 365,
    };
  });
  return {
    id: report.id,
    day: report.day,
    bandBps: report.bandBps,
    crops,
    anyFirstYearReachable: crops.some((crop) => crop.firstYearReachable),
  };
});

const reachableCrops = reportRows.flatMap((row) =>
  row.crops
    .filter((crop) => crop.firstYearReachable)
    .map((crop) => `${row.id}@${row.day}:${crop.marketCropId}`),
);

console.log(
  JSON.stringify(
    {
      seed: '1',
      openingInventory: run.state.inventory.map((row) => ({
        productId: row.productId,
        quantity: row.quantity,
        unit: row.unit,
      })),
      openingCropLots: run.state.inventory.filter((row) =>
        catalog.crops.crops.some((crop) => crop.id === row.productId),
      ).length,
      reports: reportRows,
      firstYearReachableReportSales: reachableCrops,
      note: 'firstYearReachable is true only when the report day is at or after the crop harvest window opens within year 0 (year_offset 0).',
    },
    null,
    2,
  ),
);
