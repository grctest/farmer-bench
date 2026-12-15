import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Test weight and protein - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Quality card on the harvest banner and lot
 * card, a "protein target" suggestion during the growing season and the
 * elevator band ladder.
 *
 * Analysis (Partially supported): test weight and protein are published on the
 * lot with a catalog-scaled test-weight gauge and the sample tool exists, but
 * there is no band ladder, no price effect per band, no segregation panel
 * beyond a bin-mixing warning and no malting-contract surface; protein is a
 * bare number with no band, buyer meaning or timestamp.
 */
const prompt = loadPrompt('sales-prompts/16-test-weight-protein-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The harvest sample shows test weight, protein, band and sample time.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // Test weight and protein exist only inside a lot's Quality detail, which
    // needs a harvested lot, and the sample tool is a generic form.
    await expect(
      office.getByRole('heading', { name: /Saleable lots/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: test weight (lb/bu) and protein (%) appear only in a lot Quality detail with no band and no sample time, and the sample action is a generic form with no result card',
    );
    await expect(office.getByText(/sample time/i)).toBeVisible();
  });

  test('The band ladder shows the price effect of each band.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The only band vocabulary on the desk belongs to buyer standing.
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    await expect(office.getByText('Band').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no quality band ladder and no per-band price effect - the buyer standing band is a different thing entirely',
    );
    await expect(office.getByText(/band ladder/i)).toBeVisible();
  });

  test('Segregation warns about value lost to blending before it happens.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: /Saleable lots/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the bin-mixing warning is one sentence that mentions grade, never the lost premium in dollars, and no band-based routing action exists',
    );
    await expect(office.getByText(/value lost/i)).toBeVisible();
  });

  test('A malting contract shows its requirements and penalties before signing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the contract book is a generic card list with a max-moisture row - no malting card lists protein or test-weight requirements, the premium and the penalty before signing',
    );
    await expect(office.getByText(/malting/i).first()).toBeVisible();
  });

  test('The settlement ticket applies the same band the player saw.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: no quality band is shown on the lot card, so no settlement ticket can apply or repeat the band the player saw - the quote applies a grade discount only",
    );
    await expect(office.getByText(/band applied/i)).toBeVisible();
  });

  test('The same seed produces the same samples, bands and settlements.', async ({
    page,
  }) => {
    const fingerprint = async (sessionId: string): Promise<string> => {
      const detail = await sessionDetail(page.request, sessionId);
      const context = detail.context as unknown as Record<string, unknown>;
      return JSON.stringify({
        finance: context['finance'],
        desks: context['desks'],
        crops: context['crops'],
      });
    };
    const first = await createSession(page.request, { seed: 'ux-test-weight' });
    const second = await createSession(page.request, {
      seed: 'ux-test-weight',
    });
    try {
      expect(
        await fingerprint(second.sessionId),
        'the same seed rebuilds the same sample and band inputs',
      ).toBe(await fingerprint(first.sessionId));
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
  });

  test('Test weight (lb/bu) and protein (%) are bounded, unit-labelled and time-stamped; no unit is swapped anywhere in the flow.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no control or readout bounds test weight or protein, labels both units together, or stamps a sample time on the market view',
    );
    await expect(office.getByText(/lb\/bu/i).first()).toBeVisible();
    await expect(office.getByText(/protein/i).first()).toBeVisible();
  });

  test("The sale dialog shows the buyer's band and its price effect before Review, and the receipt applies that same band.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the sale dialog has no buyer band line for the lot's quality and no receipt applying it - counterparty badges show standing, not a quality band",
    );
    await expect(office.getByText(/buyer's band/i)).toBeVisible();
  });

  test('An unsampled lot reads "not sampled" with no band price, never a feed-band default.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: /Saleable lots/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an unsampled lot prints "ungraded" and still carries a net quote - no "not sampled" state withholds a band price',
    );
    await expect(office.getByText(/not sampled/i)).toBeVisible();
  });

  test('At 360 px the ladder has no horizontal overflow, targets are 44 px, and axe is clean with the sale dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await marketDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names that the band shown in the ladder is the band applied on the ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no quality band on the ladder and none on the ticket, so the two cannot be compared',
    );
    await expect(office.getByText(/band applied on the ticket/i)).toBeVisible();
  });
});
