import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Lender-covenant and collateral farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Finance desk with a "Lender" header
 * (rating, borrowing base, next review, covenant lights), the covenant board,
 * the collateral shelf, the package checklist, the guarantee quote card and
 * the distress tray.
 */
const prompt = loadPrompt('scenario-prompts/43-lender-covenant-collateral-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('What-if values are visibly separate from live values and never mutate state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no what-if guarantee calculator at all, so no what-if value can be separated from live values',
    );
    await expect(office.getByText(/what-if/i).first()).toBeVisible();
  });

  test('Each covenant shows its threshold, current value, headroom, status and next remedy.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no covenant board renders a threshold, current value, headroom, status or remedy; covenants appear only as records when reported',
    );
    await expect(
      office.getByRole('region', { name: /^Covenant board$/ }),
    ).toBeVisible();
  });

  test('The collateral shelf shows engine value, advance rate, pledged value, lien holder and release condition.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no collateral shelf lists engine value, advance rate, pledged value, lien holder and release condition per asset',
    );
    await expect(
      office.getByRole('region', { name: /^Collateral shelf$/ }),
    ).toBeVisible();
  });

  test('A liened asset cannot be sold from any outlet, and the block names the loan and the release action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no blocked sale names the loan behind a lien and links the release action; the lender shelf lists lots and a payoff verb only',
    );
    await expect(
      office.getByRole('region', { name: /^Lien block$/ }),
    ).toBeVisible();
  });

  test("The package checklist shows each document's status and its effect on limits or spread.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no package checklist lists required documents with their status or their effect on limits and spread',
    );
    await expect(
      office.getByRole('region', { name: /^Package checklist$/ }),
    ).toBeVisible();
  });

  test('A guarantee quote is labeled as a quote and the request is a separate action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no guarantee quote card exists, so nothing is labelled "quote only" and no request action stands apart from it',
    );
    await expect(office.getByText(/quote only/i).first()).toBeVisible();
  });

  test('Credit access reconciles applications, disbursements, interest, fees, cash, debt and NAV for the season.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no season table reconciles applications, disbursements, interest, fees, cash, debt and NAV for credit access',
    );
    await expect(
      office.getByRole('region', { name: /^Credit access$/ }),
    ).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the Lender header, board or shelf; loans, assets and documents are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Money desk prints raw record ids and tool names in the open (mono ids in the records list and the enabling tool on obligations)',
    );
    await noEngineIds(page);
  });

  test('Draw and request amounts are bounded by headroom or cap, unit-labelled and defaulted; an over-limit entry shows its error at the field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no draw or request amount field is rendered with a headroom bound, a $ unit and a default; the line is a static readout',
    );
    await expect(
      office.getByRole('region', { name: /^Draw field$/ }),
    ).toBeVisible();
  });

  test('Borrowing base, covenant headroom and lien state sit beside each choice, and what-if values are visually distinct from live values.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no credit or collateral choice carries the borrowing base, covenant headroom and lien state beside it, and no what-if value exists',
    );
    await expect(
      office.getByRole('region', { name: /^Lender header$/ }),
    ).toBeVisible();
  });

  test('A pledge ends in an in-dialog receipt, and a test names it: pledging an asset raises the borrowing base and marks the asset liened everywhere it is listed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no pledge flow exists with an in-dialog receipt showing the borrowing base before and after and the asset marked liened everywhere',
    );
    await expect(
      office.getByRole('region', { name: /^Pledge receipt$/ }),
    ).toBeVisible();
  });
});
