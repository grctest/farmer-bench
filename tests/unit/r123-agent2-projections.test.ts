/** Round-123 agent-2 sweep: owned-land property tax projection on the tax desk. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('property tax desk projection', () => {
  test('publishes assessment, installments and partial paid state', () => {
    const base = buildStartingState(catalog);
    const ownedAcres = base.land.parcels
      .filter((parcel) => parcel.tenure === 'owned')
      .reduce((sum, parcel) => sum + parcel.acres, 0);
    const state = {
      ...base,
      finance: {
        ...base.finance,
        propertyTaxAccruedCents: 100_000,
        propertyTaxInstallmentsPaid: 1,
      },
    };
    const observation = buildObservation(state as never, {});
    const tax = (
      observation as unknown as {
        tax?: {
          propertyTax?: {
            ownedAcres?: number;
            assessmentCentsPerAcre?: number;
            accruedCents?: number;
            installmentsPaid?: number;
            firstInstallmentCents?: number;
            secondInstallmentCents?: number;
            paidCents?: number;
            unpaidCents?: number;
            status?: string;
          };
        };
      }
    ).tax?.propertyTax;
    expect(tax?.ownedAcres).toBe(ownedAcres);
    expect(tax?.assessmentCentsPerAcre).toBeGreaterThan(0);
    expect(tax?.accruedCents).toBe(100_000);
    expect(tax?.installmentsPaid).toBe(1);
    expect(tax?.firstInstallmentCents).toBe(50_000);
    expect(tax?.secondInstallmentCents).toBe(50_000);
    expect(tax?.paidCents).toBe(50_000);
    expect(tax?.unpaidCents).toBe(50_000);
    expect(tax?.status).toBe('partial');
  });

  test('reports paid once both installments are posted', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      finance: {
        ...base.finance,
        propertyTaxAccruedCents: 100_000,
        propertyTaxInstallmentsPaid: 2,
      },
    };
    const observation = buildObservation(state as never, {});
    const tax = (
      observation as unknown as {
        tax?: { propertyTax?: { unpaidCents?: number; status?: string } };
      }
    ).tax?.propertyTax;
    expect(tax?.unpaidCents).toBe(0);
    expect(tax?.status).toBe('paid');
  });
});
