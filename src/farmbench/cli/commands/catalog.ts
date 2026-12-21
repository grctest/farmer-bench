/** Handles catalog subcommands and reports load failures without throwing. */
// @lat: [[cli-commands#CLI commands#Catalog and smoke]]
export async function runCatalogCommand(
  args: readonly string[],
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  if (args.length !== 1 || args[0] !== 'check') {
    writeError('Usage: farmbench catalog check');
    return 2;
  }

  try {
    const { loadCatalogBundle } = await import('../../catalog/loader.ts');
    const bundle = await loadCatalogBundle();
    const productCategories = new Set(
      bundle.products.products.map((product) => product.category),
    );
    writeOutput(
      JSON.stringify(
        {
          kind: 'catalog_check',
          schemaVersion: 1,
          counts: {
            calendarCheckpoints: bundle.calendar.checkpoints.length,
            crops: bundle.crops.crops.length,
            productCategories: productCategories.size,
            products: bundle.products.products.length,
            priceIndices: bundle.products.price_indices.length,
            supplierPolicies: bundle.products.supplier_policies.length,
            unpricedRequirements: bundle.products.unpriced_requirements.length,
            machines: bundle.equipment.machines.length,
            startingFleet: bundle.equipment.starting_fleet.length,
            parcels: bundle.parcels.parcels.length,
            animals: bundle.animals.animals.length,
            marketChannels: bundle.markets.channels.length,
            grainHandlingProfiles: bundle.grainHandling.profiles.length,
          },
          catalogHash: bundle.hash,
          // Provenance is a separate authority from the content hash; print
          // both so a register drift is visible from the CLI.
          catalogProvenance: bundle.provenance,
        },
        null,
        2,
      ),
    );
    return 0;
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Catalog check failed.',
    );
    return 1;
  }
}
