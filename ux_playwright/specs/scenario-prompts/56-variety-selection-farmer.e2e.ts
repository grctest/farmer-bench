import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { createSession, openOffice, stopSession, submitTurn } from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Variety-selection farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Seed board on the Crop desk; a field-fit
 * card; a variety comparison table; an Order drawer; a Stewardship panel;
 * suggestion cards ("Field 5 is stony - consider a variety with stronger
 * emergence"); journal and inbox.
 *
 * Analysis (Partially supported): the Crop desk publishes a variety table,
 * seed lots, per-field pH and a seed-stewardship card, but there is no field-fit
 * card, no honest ranking, no market strip beside the comparison, no order
 * drawer that stages the deal, and no variety identity on the stand or at
 * harvest.
 *
 * Results (prompt_results/agent-readiness-v6/variety-selection-farmer):
 * partially functional; findings 2 medium, 3 low - the ranking consumes only
 * soil class, never the other persisted field stress or a destination price
 * (F-VS-01), and refuge compliance re-reads the caller's own attestation
 * instead of measured planted refuge (F-VS-02).
 */
const prompt = loadPrompt('scenario-prompts/56-variety-selection-farmer.md');

/** The farm office with the Crop desk open. */
async function cropDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The ranking is clearly labelled as general and separate from market offers.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The variety table exists with maturity, yield and seed-cost columns...
    await expect(
      office.getByRole('heading', { name: 'Varieties' }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Maturity' }).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Seed cost' }).first(),
    ).toBeVisible();
    // Engine authority (stage 2): the ranking tool exists and refuses a
    // missing crop with the published reason; maturity and frost trade off in
    // the published formula.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const noCrop = await submitTurn(page.request, sessionId, [
        { name: 'get_variety_ranking', args: {} },
      ]);
      expect(noCrop.ok, 'a ranking without a crop is refused').toBe(false);
      expect(noCrop.code).toBe('VALIDATION_ERROR');
      const ranked = await submitTurn(page.request, sessionId, [
        { name: 'get_variety_ranking', args: { crop: 'corn' } },
      ]);
      expect(ranked.ok, `the corn ranking should answer: ${ranked.code}`).toBe(
        true,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    // ...but it is a flat, unsorted table: no rank, no cold-risk band and no
    // "not adjusted for this field" caveat, and market offers are not beside
    // it.
    test.fail(
      true,
      'gap: the crop desk shows a flat variety table - there is no ranked comparison, no "General ranking - not adjusted for this field" label and no market-offer strip kept separate from the ranking',
    );
    await expect(
      office.getByText(/not adjusted for this field/i),
    ).toBeVisible();
  });

  test('The order shows cost per acre, deposit, delivery date and refuge requirement before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Varieties' }),
    ).toBeVisible();
    // The seed rows carry the catalog seed-cost premium...
    await expect(
      office.getByRole('columnheader', { name: 'Seed cost' }).first(),
    ).toBeVisible();
    // ...but there is no order drawer staging the deal. The report: "The order
    // dialog never states the deposit, the acres implied by bags, or the refuge
    // line as part of the deal before Confirm."
    test.fail(
      true,
      'gap: no seed order drawer stages the deal - cost per acre, deposit, delivery date and refuge requirement are never shown together before Confirm',
    );
    await expect(
      office.getByRole('region', { name: 'Order drawer' }),
    ).toBeVisible();
  });

  test('Planting shows the variety and the seed actually consumed on the stand card.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The seed lots section is real, and it is honest that variety identity
    // does not travel: "seed and harvest lots do not carry a crop or variety
    // binding to the dashboard."
    await expect(
      office.getByRole('heading', { name: 'Seed lots & population' }),
    ).toBeVisible();
    await expect(
      office.getByText(/do not carry a crop or variety binding/),
    ).toBeVisible();
    // ...so no stand card can name the planted variety or the seed consumed.
    test.fail(
      true,
      'gap: no stand card names the planted variety or the seed consumed - seed and harvest lots do not carry a crop or variety binding to the dashboard',
    );
    await expect(
      office.getByText(/variety .*planted|planted .*variety/i),
    ).toBeVisible();
  });

  test('Refuge and cleanout are counted from real planted acres, not caller claims.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The seed-stewardship card exists and is honest about having no seed
    // lots yet...
    await expect(office.getByText('Seed production')).toBeVisible();
    await expect(office.getByText(/No seed lots yet/)).toBeVisible();
    // ...but no refuge or cleanout accounting is shown for an order or a
    // planting. The report: "Stewardship is backwards-looking:
    // SeedProductionCard audits seed already harvested, while a refuge on an
    // in-flight order only exists as two optional number fields."
    test.fail(
      true,
      'gap: no refuge or cleanout accounting at order or planting - the seed-production card audits harvested lots only, and an order refuge is two optional number fields; F-VS-02 (Medium): on a first trait-seed order the refuge gate accepts the caller refugeAcres/refugeTotalAcres, stamps them on the seed lot, and every later check treats that stamp as truth while the required share is 20%',
    );
    await expect(
      office.getByRole('region', { name: 'Stewardship' }),
    ).toBeVisible();
  });

  test('A saved-seed or unlicensed lot is refused with the relicense or certified-seed path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Seed lots & population' }),
    ).toBeVisible();
    // No lot shows its licence state and no refusal offers a relicense quote
    // or certified-seed path. The report: "the order form does not offer
    // saved-seed fields in Guided."
    test.fail(
      true,
      'gap: no lot shows its licence state, and no refusal offers a relicense quote or a certified-seed path on the Crop desk; stage 4: an unlicensed trait lot refuses as SEED_LICENSE_REQUIRED (enabling relicense_seed) and a broken seed chain as SEED_CHAIN_REQUIRED (enabling order_input)',
    );
    await expect(
      office.getByRole('button', { name: /relicense/i }),
    ).toBeVisible();
  });

  test('The order quantity is a whole-bag stepper bounded by stock cap, cash and refuge, with bags and the implied acres shown together.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByText('Crop desk')).toBeVisible();
    // There is no order form on the desk at all - the generic order action is
    // a tool form elsewhere - so nothing bounds bags or shows implied acres.
    test.fail(
      true,
      'gap: there is no seed order form with a whole-bag stepper, cap/cash/refuge bounds, or bags shown together with the acres they imply',
    );
    await expect(
      office.getByRole('spinbutton', { name: /bags/i }),
    ).toBeVisible();
  });

  test("Variety and field are pickers from the farm's own lists; no SKU or id is typed by hand.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Varieties' }),
    ).toBeVisible();
    // The desk is honest that no lot picker exists and that seed and harvest
    // lots carry no variety binding...
    await expect(
      office.getByText(
        /A lot picker .* and variety performance are Not published/,
      ),
    ).toBeVisible();
    // ...and there is no order form with variety and field pickers.
    test.fail(
      true,
      'gap: there is no order form with variety and field pickers - the variety table is read-only and the field is addressed by raw id',
    );
    await expect(
      office.getByRole('combobox', { name: /variety/i }),
    ).toBeVisible();
  });

  test('The order drawer keeps its receipt - deposit, delivery date, total - until dismissed, and the basket shows the same numbers.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByText('Crop desk')).toBeVisible();
    // There is no order drawer, receipt or basket on the Crop desk.
    test.fail(
      true,
      'gap: there is no order drawer, receipt or basket on the Crop desk, so no numbers can be kept or repeated',
    );
    await expect(
      office.getByRole('region', { name: 'Order receipt' }),
    ).toBeVisible();
  });

  test('At 360 px the comparison has no horizontal overflow and every row keeps its cost and maturity labels.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await noOverflow360(page, { dialog: true });
    // The variety table keeps its column labels at 360 px...
    await expect(
      office.getByRole('columnheader', { name: 'Maturity' }).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Seed cost' }).first(),
    ).toBeVisible();
    // ...but there is no per-variety card view or compact mode; the table is
    // the only presentation.
    test.fail(
      true,
      'gap: the comparison has no compact mode or one-card-per-variety layout with the same cost and maturity labels - the table is the only view',
    );
    await expect(
      office.getByRole('button', { name: /compact/i }),
    ).toBeVisible();
  });

  test('A blocked order names its reason on the control, and axe reports no serious or critical violation on the board or the drawer.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await axeClean(page, { dialog: true });
    // The desk is axe-clean, but there is no order control for a blocked order
    // to write its reason on.
    test.fail(
      true,
      'gap: there is no order control, so a blocked order has no reason written on it and no smallest-fix link',
    );
    await expect(
      office.getByRole('button', { name: /order/i }).first(),
    ).toBeDisabled();
  });
});
