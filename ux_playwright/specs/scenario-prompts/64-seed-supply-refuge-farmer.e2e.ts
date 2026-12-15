import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Seed-supply and refuge farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Supply desk with a Seed shelf; a Market
 * board; an Order basket; a Refuge tracker; a Stewardship card; suggestion
 * cards ("Supplier strike: seed ETA moved 3 days - alternate available");
 * journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/64-seed-supply-refuge-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('On-hand and incoming seed are shown separately before any order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The market desk publishes input prices and on-hand quantities...
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    // ...but nothing separates on-hand from incoming seed.
    test.fail(
      true,
      'gap: input rows show a catalog price and on-hand quantity; incoming seed is never listed separately',
    );
    await expect(office.getByText(/incoming/i)).toBeVisible();
  });

  test('The order preview shows unit price, deposit, delivery date and refuge requirement.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no seed order preview - no deposit, delivery date or refuge requirement is shown',
    );
    await expect(office.getByRole('region', { name: 'Order basket' })).toBeVisible();
  });

  test('A partial fill is shown as partial, with the planting risk it creates.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no order exists to be partially filled, and no planting-risk line is shown',
    );
    await expect(office.getByText(/partial fill/i)).toBeVisible();
  });

  test('Refuge evidence is tracked at order and at planting, with the shortfall code and advice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no refuge tracker - registered versus planted acres, a shortfall code or advice is never shown',
    );
    await expect(office.getByText(/refuge/i)).toBeVisible();
  });

  test('A saved-seed or unlicensed lot is refused with the relicense path and quote.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no seed lot shows a license state and no refusal offers a relicense path or quote',
    );
    await expect(office.getByText(/relicense/i)).toBeVisible();
  });

  test('Shock badges show remaining days and an alternate path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: with no active shock the badge is absent; when one exists it shows an end date but no remaining-days countdown and no alternate path',
    );
    await expect(office.getByText(/alternate (supplier|variety)/i)).toBeVisible();
  });

  test('The order form uses pickers for product, supplier, variety and lot, and a whole-bag stepper bounded by cap and cash.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no order form with product/supplier/variety/lot pickers or a bounded whole-bag stepper',
    );
    await expect(office.getByRole('spinbutton', { name: /bags/i })).toBeVisible();
  });

  test('The order receipt - unit price, deposit, delivery date, refuge line, total - stays in the basket until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no order is placed, so no receipt keeps the unit price, deposit, delivery date, refuge line or total',
    );
    await expect(office.getByRole('region', { name: 'Order receipt' })).toBeVisible();
  });

  test('A missing lot quantity shows "count pending", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a lot without a published count is not distinguished - there is no "count pending" state',
    );
    await expect(office.getByText(/count pending/i)).toBeVisible();
  });

  test('At 360 px the basket has no horizontal overflow, and axe reports no serious or critical violation on the desk or basket.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no order basket - only the market desk inside the office dialog can be measured and scanned',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: 'Order basket' }),
    ).toBeVisible();
  });
});
