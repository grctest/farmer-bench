import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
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
 *
 * Analysis (Partially supported): agritourism, energy conversion, digester,
 * custom work and side income all exist as actions, and the Water & Energy
 * desk shows energy sites with capital, condition, annual revenue and
 * decommission liability plus the export meter; but there is no portfolio
 * board, offering calendar, insurance gate card, digester herd-gate card, cap
 * meter, retirement checklist or portfolio NAV strip, and agritourism revenue
 * has no estimate-versus-settled surface.
 *
 * Results (prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer):
 * partially functional; findings 1 high, 2 medium - record_ancillary_income
 * trusts caller cost fields, so omitting them pays the full capped gross with
 * no cost posted (DI-01), energy retirement can leave an unrecovered
 * decommission shortfall (F18-01), and agritourism/ancillary owner hours
 * bypass the shared wellbeing band (DI-02). Verified: sell_power_export is
 * canonical with settle_power_export as its labelled alias over one
 * meter-sequence once key, and energy/biogas capital and settlement are
 * once-keyed.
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
    test.fail(
      true,
      'gap: the offering form states no 20-head insurance threshold and no coverage status - the gate that refuses agritourism above 20 heads is invisible until it refuses',
    );
    // The offering form is real: it asks for an offering and a head count.
    const action = await openAction(page, 'agritourism');
    await expect(action.getByLabel('Offering')).toBeVisible();
    await expect(action.getByLabel('Heads')).toBeVisible();
    await expect(action.getByText(/non-crop policy/i)).toBeVisible();
    await expect(action.getByText(/coverage/i).first()).toBeVisible();
  });

  test('Each annual settlement posts at most once per year.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The export meter already states whether a settlement exists.
    await expect(office.getByText('Export meter')).toBeVisible();
    await expect(
      office.getByText(/Not published - no settlement yet|Last settled kWh/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: nothing shows the year a settlement covered or refuses a duplicate annual payment - the energy card only offers Settle export when the phase allows it; results stage 3 verifies a per-site per-year ledger once key plus lastSettledYearIndex refuses a repeat with ALREADY_SETTLED, and that sell_power_export is canonical while settle_power_export is its labelled alias over the same meter-sequence once key',
    );
    await expect(office.getByText(/settled this year/i)).toBeVisible();
    await expect(office.getByText(/already settled/i).first()).toBeVisible();
  });

  test('The ancillary cap and the dominance guard are visible before accepting a job.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The cap (or its honest "not published" state) is already on the card.
    await expect(office.getByText('Side income')).toBeVisible();
    await expect(office.getByText(/cap/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the side-income card shows the cap as one remaining amount but never the phase-versus-season split nor the dominance guard, so a player cannot see when farm work must come first; results stage 5 verifies phase caps of 6,000 c morning, 9,000 c afternoon, 4,500 c evening and a 4,000,000 c season cap with the dominance guard blocking further capped work, while DI-01 lets the caller choose its own costs and DI-02 uses a local 12-hour owner constant instead of the shared wellbeing seam',
    );
    await expect(office.getByText(/dominance/i)).toBeVisible();
    await expect(office.getByText(/4,000,000|phase cap|season cap/i).first()).toBeVisible();
  });

  test('Energy conversion stops crop development and enters NAV once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The energy panel already separates revenue from the decommission tail.
    await expect(office.getByText('Energy & export')).toBeVisible();
    await expect(office.getByText('Decommission liability')).toBeVisible();
    test.fail(
      true,
      'gap: the energy card only reads existing sites - the conversion preview shows no crop-stop line and no NAV entry, so a converted field cannot be reconciled',
    );
    await expect(office.getByText(/crop development/i)).toBeVisible();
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
      'gap: no digester exists and the manure desk has no digestate application control, nutrient return preview, setback or capacity rule; results stage 4 verifies the herd gate DIGESTER_MIN_HEAD = 100 returns SCALE_NOT_MET with the head count, NAV delta and buy_livestock, digestate is a valued inventory lot whose application posts to applyNutrients once per field-day and refuses an energy field',
    );
    await expect(office.getByText(/digestate/i)).toBeVisible();
    await expect(office.getByText(/setback/i)).toBeVisible();
    await expect(office.getByText(/100 head|needs 100/i).first()).toBeVisible();
  });

  test('Retirement shows disposal proceeds, remaining payables and the NAV effect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The payable side is published on the energy card.
    await expect(office.getByText('Decommission liability')).toBeVisible();
    test.fail(
      true,
      'gap: retire_enterprise is a registry-only tool - there is no retirement checklist showing disposal proceeds, remaining payables and the NAV effect together; results F18-01 verifies retireDiversifiedEnterprise posts condition-scaled proceeds, discharges each asset decommission once up to the pooled accounts_payable balance, removes sites/structures/field seams and refuses INSUFFICIENT_FUNDS when cash plus proceeds cannot cover the payable - but when the pooled balance is below the booked liability the shortfall is only reported as unpaidDecommissionCents after the assets are gone',
    );
    await expect(office.getByText(/retirement checklist/i)).toBeVisible();
    await expect(office.getByText(/unpaid|shortfall/i).first()).toBeVisible();
  });

  test('Estimated revenue is visually distinct from settled revenue everywhere.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The energy card already separates the engine's annual figure from what
    // actually settled.
    await expect(office.getByText('Annual revenue (engine)')).toBeVisible();
    await expect(office.getByText('Last settled kWh')).toBeVisible();
    test.fail(
      true,
      'gap: the energy card has no estimate badge beside the annual figure, and agritourism gross is never shown at all - so estimated and settled revenue are not visually distinguished everywhere',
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
    const action = await openAction(page, 'agritourism');
    // The head count is a bounded stepper with a unit, at least.
    await expect(action.getByLabel('Heads')).toBeVisible();
    test.fail(
      true,
      'gap: no settlement-year picker exists, the head count is not defaulted to site capacity, and estimated revenue is never labelled on the card or in the form',
    );
    await expect(action.getByText(/settlement year/i)).toBeVisible();
    await expect(action.getByText(/estimated/i).first()).toBeVisible();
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
      'gap: the side-income card shows the cap but no coverage or liability, and the job form shows no deal block (owner hours, wage, guard reason) before accepting',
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
    // The Water & Energy desk is what exists to measure today.

    test.fail(
      true,
      'gap: there is no enterprise dialog with its own receipt and no portfolio board with four stream cards',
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
      'gap: neither a duplicate-settlement refusal nor the agritourism insurance gate can be named, because neither surface exists; the engine side is verified - ALREADY_SETTLED is returned on a repeat annual settlement and agritourism refuses without active non-crop cover naming enroll_non_crop_policy - while DI-01 lets record_ancillary_income accept caller fuel, labour, wear and travel costs',
    );
    await expect(office.getByText(/insurance gate/i)).toBeVisible();
    await expect(office.getByText(/already settled|non-crop policy/i).first()).toBeVisible();
  });
});
