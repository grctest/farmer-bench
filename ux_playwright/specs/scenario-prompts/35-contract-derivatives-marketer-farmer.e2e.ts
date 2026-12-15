import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Contract and derivatives marketer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk with a "Book" header (open
 * contracts, priced units, unpriced units, margin, receivables), the contract
 * book, the offer board, the option chain, the plan sheet and the collections
 * tray; the Grain sale wizard for delivery.
 */
const prompt = loadPrompt('scenario-prompts/35-contract-derivatives-marketer-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A contract row separates futures price, basis, fees and penalty terms and shows committed versus held units.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no contract row separates futures price, basis, fees and penalty terms, or shows committed versus held units',
    );
    await expect(
      office.getByRole('region', { name: /^Contract row$/ }),
    ).toBeVisible();
  });

  test('A roll or cancel previews the engine mark, the fee and the units released.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no roll or cancel preview shows the engine mark, the fee and the units released',
    );
    await expect(
      office.getByRole('region', { name: /^Roll preview$/ }),
    ).toBeVisible();
  });

  test('An option position shows premium, margin, worst case, expiry and the lot it hedges.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no option position card shows premium, margin, worst case, expiry or the physical lot it hedges',
    );
    await expect(
      office.getByRole('region', { name: /^Option position$/ }),
    ).toBeVisible();
  });

  test('A receivable and a buyer default are visible with due date, haircut, appeal path and standing effect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no collections tray shows a receivable with its due date, a default haircut, the appeal path or the standing effect',
    );
    await expect(
      office.getByRole('region', { name: /^Collections tray$/ }),
    ).toBeVisible();
  });

  test('The plan sheet keeps revision history, and a forecast is visibly distinct from an engine price.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no plan sheet keeps revisions, and forecast records are not visually separated from engine prices',
    );
    await expect(
      office.getByRole('region', { name: /^Plan sheet$/ }),
    ).toBeVisible();
  });

  test('Every settlement line is marked settled or estimate and matches the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no settlement receipt marks each line settled or estimate, and none reconciles with the ledger',
    );
    await expect(
      office.getByRole('region', { name: /^Settlement receipt$/ }),
    ).toBeVisible();
  });

  test('No forecast or caller-supplied price ever appears as settlement truth.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: forecast records carry no "does not move prices" statement and are not marked as records rather than settlement truth',
    );
    await expect(
      office.getByRole('region', { name: /^Forecast card$/ }),
    ).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the offer board, contract book or option chain; contracts and lots are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Market desk prints raw product and record ids in the open (mono ids on the price board and in the market records list)',
    );
    await noEngineIds(page);
  });

  test('Every price, basis, units and strike field is bounded, unit-labelled and defaulted where safe; the units field cannot exceed the unpriced units shown beside it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no price, basis, units or strike field is rendered with bounds, a unit chip and a default, and no unpriced-units cap is shown beside units',
    );
    await expect(
      office.getByRole('region', { name: /^Offer composer$/ }),
    ).toBeVisible();
  });

  test('Current position (units held, margin posted, open contracts) sits next to every choice, and forecasts are visually separated from engine prices.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no choice carries the current position beside it, and forecasts are not visually separated from engine prices',
    );
    await expect(
      office.getByRole('region', { name: /^Position beside choice$/ }),
    ).toBeVisible();
  });

  test("Signing a contract ends in an in-dialog receipt, and a test names it: a signed contract's units leave the unpriced pool and its fee appears in the settlement lines.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no signing flow with an in-dialog receipt showing units leaving the unpriced pool and the fee posting to settlement lines',
    );
    await expect(
      office.getByRole('region', { name: /^Contract receipt$/ }),
    ).toBeVisible();
  });
});
