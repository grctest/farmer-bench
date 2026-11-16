/** Catalog cross-reference matrix. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  buildCatalogBundle,
  loadCatalogBundle,
} from '../../../src/farmbench/catalog/loader.ts';

const loaded = await loadCatalogBundle();

/** Mutated. */
function mutated(): typeof loaded {
  return structuredClone(loaded);
}

// @lat: [[unit-catalog#Catalog unit tests#catalog cross-reference matrix]]
describe('catalog cross-reference matrix', () => {
  test('equipment, parcel, community, certification, sensor and variety references fail precisely', () => {
    const startingFleet = mutated();
    const starting = startingFleet.equipment.starting_fleet[0];
    if (starting === undefined) throw new Error('missing starting fleet');
    starting.machine_id = 'unknown_machine';
    expect(() => buildCatalogBundle(startingFleet)).toThrow(
      /starting_fleet\[0\]\.machine_id references unknown machine "unknown_machine"/,
    );

    const cropScope = mutated();
    const machine = cropScope.equipment.machines[0];
    if (machine === undefined) throw new Error('missing machine');
    machine.crop_scope = ['wheat' as never];
    expect(() => buildCatalogBundle(cropScope)).toThrow(
      /crop_scope references unknown crop "wheat"/,
    );

    const duplicateParcel = mutated();
    const secondParcel = duplicateParcel.parcels.parcels[1];
    const firstParcel = duplicateParcel.parcels.parcels[0];
    if (firstParcel === undefined || secondParcel === undefined) {
      throw new Error('missing parcel fixture');
    }
    secondParcel.id = firstParcel.id;
    expect(() => buildCatalogBundle(duplicateParcel)).toThrow(
      /parcels\[1\]\.id duplicates parcel/,
    );

    const leaseAcres = mutated();
    const lease = leaseAcres.parcels.parcels.find(
      (parcel) => parcel.starting_lease,
    );
    if (lease === undefined) throw new Error('missing starting lease');
    lease.acres += 1;
    expect(() => buildCatalogBundle(leaseAcres)).toThrow(
      /starting lease acres must equal 40/,
    );

    const neighbourCrop = mutated();
    const neighbour = neighbourCrop.community.neighbours[0];
    if (neighbour === undefined) throw new Error('missing neighbour');
    neighbour.crop_id = 'wheat';
    expect(() => buildCatalogBundle(neighbourCrop)).toThrow(
      /community\.neighbours\[0\]\.crop_id references unknown crop "wheat"/,
    );

    const certificationCrop = mutated();
    const certification = certificationCrop.certifications.certifications[0];
    if (certification === undefined) throw new Error('missing certification');
    certification.crop_ids = ['wheat'];
    expect(() => buildCatalogBundle(certificationCrop)).toThrow(
      /certifications\[0\]\.crop_ids references unknown crop "wheat"/,
    );

    const sensorCrop = mutated();
    const sensor = sensorCrop.sensors.sensors[0];
    if (sensor === undefined) throw new Error('missing sensor');
    sensor.supported_crop_ids = ['wheat' as never];
    expect(() => buildCatalogBundle(sensorCrop)).toThrow(
      /sensors\[0\]\.supported_crop_ids references unknown crop "wheat"/,
    );

    const varietyCrop = mutated();
    const variety = varietyCrop.varieties.varieties[0];
    if (variety === undefined) throw new Error('missing variety');
    variety.crop_id = 'wheat' as never;
    expect(() => buildCatalogBundle(varietyCrop)).toThrow(
      /varieties\[0\]\.crop_id references unknown crop "wheat"/,
    );
  });

  test('frontier catalogs reject unknown crop, parcel, animal and product references', () => {
    const options = mutated();
    if (options.options === undefined)
      throw new Error('missing options catalog');
    const contract = options.options.contracts[0];
    if (contract === undefined) throw new Error('missing option contract');
    contract.underlying_crop_id = 'wheat' as never;
    expect(() => buildCatalogBundle(options)).toThrow(
      /options\.contracts\[0\]\.underlying_crop_id references unknown crop "wheat"/,
    );

    const strikes = mutated();
    if (strikes.options === undefined)
      throw new Error('missing options catalog');
    const strikeContract = strikes.options.contracts[0];
    if (strikeContract === undefined)
      throw new Error('missing option contract');
    strikeContract.min_strike_cents = 900;
    strikeContract.max_strike_cents = 100;
    expect(() => buildCatalogBundle(strikes)).toThrow(
      /options\.contracts\[0\] max strike precedes min strike/,
    );

    const competitors = mutated();
    if (competitors.competitors === undefined) {
      throw new Error('missing competitors catalog');
    }
    const competitor = competitors.competitors.competitors[0];
    if (competitor === undefined) throw new Error('missing competitor');
    competitor.crop_ids = ['wheat' as never];
    expect(() => buildCatalogBundle(competitors)).toThrow(
      /competitors\.competitors\[0\]\.crop_ids references unknown crop "wheat"/,
    );

    const competitorParcel = mutated();
    if (competitorParcel.competitors === undefined) {
      throw new Error('missing competitors catalog');
    }
    const parcelCompetitor = competitorParcel.competitors.competitors[0];
    if (parcelCompetitor === undefined) throw new Error('missing competitor');
    parcelCompetitor.starting_parcel_ids = ['unknown_parcel'];
    expect(() => buildCatalogBundle(competitorParcel)).toThrow(
      /competitors\.competitors\[0\]\.starting_parcel_ids references unknown parcel "unknown_parcel"/,
    );

    const zones = mutated();
    if (zones.managementZones === undefined) {
      throw new Error('missing management-zone catalog');
    }
    const zone = zones.managementZones.templates[0];
    if (zone === undefined) throw new Error('missing management zone');
    zone.preferred_crop_ids = ['wheat' as never];
    expect(() => buildCatalogBundle(zones)).toThrow(
      /management-zones\.templates\[0\]\.preferred_crop_ids references unknown crop "wheat"/,
    );

    const genetics = mutated();
    if (genetics.genetics === undefined)
      throw new Error('missing genetics catalog');
    const animal = genetics.genetics.reference_animals[0];
    if (animal === undefined) throw new Error('missing reference animal');
    animal.species_id = 'unicorn';
    expect(() => buildCatalogBundle(genetics)).toThrow(
      /genetics\.reference_animals\[0\]\.species_id references unknown animal "unicorn"/,
    );

    const ecosystems = mutated();
    if (ecosystems.ecosystemMarkets === undefined) {
      throw new Error('missing ecosystem-market catalog');
    }
    const program = ecosystems.ecosystemMarkets.programs[0];
    if (program === undefined) throw new Error('missing ecosystem program');
    program.eligible_crop_ids = ['wheat' as never];
    expect(() => buildCatalogBundle(ecosystems)).toThrow(
      /ecosystem-markets\.programs\[0\]\.eligible_crop_ids references unknown crop "wheat"/,
    );

    const shocks = mutated();
    if (shocks.supplyShocks === undefined) {
      throw new Error('missing supply-shock catalog');
    }
    const shock = shocks.supplyShocks.shocks[0];
    if (shock === undefined) throw new Error('missing supply shock');
    shock.affected_product_categories = ['unobtainium'];
    expect(() => buildCatalogBundle(shocks)).toThrow(
      /supply-shocks\.shocks\[0\]\.affected_product_categories references unknown category "unobtainium"/,
    );
  });

  test('water and land-auction references fail precisely', () => {
    const water = mutated();
    const source = water.water.sources[0];
    if (source === undefined) throw new Error('missing water source');
    source.max_flow_lpm = 0;
    expect(() => buildCatalogBundle(water)).toThrow(
      /water\.sources\[0\] has invalid capacity/,
    );

    const auctionParcel = mutated();
    const auction = auctionParcel.landAuctions.auctions[0];
    if (auction === undefined) throw new Error('missing auction');
    auction.parcel_id = 'unknown_parcel';
    expect(() => buildCatalogBundle(auctionParcel)).toThrow(
      /land-auctions\.auctions\[0\]\.parcel_id references unknown parcel "unknown_parcel"/,
    );

    const auctionWindow = mutated();
    const timed = auctionWindow.landAuctions.auctions[0];
    if (timed === undefined) throw new Error('missing auction');
    timed.opens_day = 200;
    timed.closes_day = 100;
    expect(() => buildCatalogBundle(auctionWindow)).toThrow(
      /land-auctions\.auctions\[0\] closes before it opens/,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildCatalogBundle).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
