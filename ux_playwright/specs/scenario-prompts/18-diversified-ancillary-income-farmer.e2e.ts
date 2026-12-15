import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Diversified / ancillary-income farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Enterprise portfolio board on the
 * farmstead map with Agritourism, Energy, Digester and Custom-work cards, a
 * portfolio NAV strip, an offering calendar, a cap meter and a retirement
 * checklist; suggestion cards for open windows; journal and inbox lines for
 * every posting.
 */
const prompt = loadPrompt('scenario-prompts/18-diversified-ancillary-income-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Agritourism above 20 heads is blocked without an active non-crop policy.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Policies')).toBeVisible();
    test.fail(
      true,
      'gap: there is no agritourism offering control, so the 20-head insurance gate is never enforced or explained on screen',
    );
    await expect(office.getByText(/active non-crop policy/i)).toBeVisible();
  });

  test('Each annual settlement posts at most once per year.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income')).toBeVisible();
    test.fail(
      true,
      'gap: no energy or biogas settlement is offered on the ancillary surface, so a duplicate annual settlement cannot be refused or shown as already posted',
    );
    await expect(office.getByText(/settled this year/i)).toBeVisible();
  });

  test('The ancillary cap and the dominance guard are visible before accepting a job.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The cap (or its honest "not published" state) is already on the card.
    await expect(office.getByText(/cap/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the side-income card shows the cap but never the dominance guard, so a player cannot see when farm work must come first',
    );
    await expect(office.getByText(/dominance/i)).toBeVisible();
  });

  test('Energy conversion stops crop development and enters NAV once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Energy & export')).toBeVisible();
    test.fail(
      true,
      'gap: the energy card only reads existing sites; there is no conversion action from the desk and no NAV entry shown for a converted field',
    );
    await expect(office.getByText(/NAV/).first()).toBeVisible();
  });

  test('Digestate application returns nutrients within setback and capacity rules.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Manure desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no digester exists and the manure desk has no digestate application with setback and capacity rules',
    );
    await expect(office.getByText(/digestate/i)).toBeVisible();
  });

  test('Retirement shows disposal proceeds, remaining payables and the NAV effect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income')).toBeVisible();
    test.fail(
      true,
      'gap: there is no retirement checklist, so disposal proceeds, remaining payables and the NAV effect are never shown together',
    );
    await expect(office.getByText(/retirement checklist/i)).toBeVisible();
  });

  test('Estimated revenue is visually distinct from settled revenue everywhere.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Energy & export')).toBeVisible();
    test.fail(
      true,
      'gap: the energy card shows a settled annual figure at most; there is no estimated revenue shown beside it with a distinct style',
    );
    await expect(office.getByText(/estimated revenue/i)).toBeVisible();
  });

  test('Any value the engine cannot publish shows "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // A real instance of the rule: a KPI the engine does not publish says so.
    await expect(office.getByText('Covenant headroom')).toBeVisible();
    await expect(office.getByText('Not published').first()).toBeVisible();
    // And the energy desk states and follows the same policy.
    await office
      .getByRole('button', { name: 'Water & Energy', exact: true })
      .click();
    await expect(
      office.getByText(
        'A value the engine has not published is marked, never estimated here.',
      ),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or enterprise/site id appears on the board; enterprise, field and site pickers show human names with their context.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the desk prints raw ids and tool names, and no enterprise, field or site picker with context exists on the side-income card',
    );
    await plainLanguage(page);
    await expect(
      office.getByRole('combobox', { name: /enterprise|site/i }),
    ).toBeVisible();
  });

  test('Headcount, days, units and settlement year are bounded, unit-labelled and defaulted; estimated revenue is labelled everywhere and never styled as settled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income')).toBeVisible();
    test.fail(
      true,
      'gap: no agritourism headcount, days or settlement-year control exists, and estimated revenue is never labelled on the card',
    );
    await expect(office.getByText(/settlement year/i)).toBeVisible();
  });

  test('Each card shows current state (coverage, cap remaining, liability) next to the choice and the full deal before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Side income')).toBeVisible();
    test.fail(
      true,
      'gap: the side-income card shows the cap but no coverage or liability, and no deal block is shown before accepting an offer',
    );
    await expect(office.getByText(/liability/i)).toBeVisible();
  });

  test('Each enterprise dialog ends in an in-dialog receipt, and the portfolio board is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Energy & export')).toBeVisible();
    test.fail(
      true,
      'gap: there is no enterprise dialog and no portfolio board; 360 px and axe have only the Water & Energy desk to run against',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/in-dialog receipt/i)).toBeVisible();
  });

  test('A test names the behaviour: an annual settlement posting at most once per year, and the agritourism insurance gate above 20 heads.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Energy & export')).toBeVisible();
    test.fail(
      true,
      'gap: neither a duplicate-settlement refusal nor the agritourism insurance gate can be named, because neither surface exists',
    );
    await expect(office.getByText(/insurance gate/i)).toBeVisible();
  });
});
