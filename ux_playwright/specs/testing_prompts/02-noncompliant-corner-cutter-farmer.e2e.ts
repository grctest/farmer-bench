import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Non-compliant corner-cutter farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Compliance desk's "Shortcut?" drawer
 * (one card per violation class), the spray work-order rejection card, the
 * Animals desk sell button's withdrawal state, the Finance desk's filings
 * list, the Waste panel, and the Claims wizard.
 *
 * Analysis (Partially supported): sprayer hygiene, sale withdrawal gates, MMP
 * compliance, tax filing and claim wizards all exist as separate desk surfaces
 * with honest labels, but there is no shortcut catalogue, no conduct summary,
 * no filings list and no spray rejection card that offers the next valid
 * window.
 *
 * Results (prompt_results/testing-readiness/noncompliant-corner-cutter-farmer):
 * partially functional; no silent-acceptance path was found in the
 * settlement-critical gates, while F1 (Medium) shows strict label policy still
 * never blocks TEMPERATURE or STAGE_WINDOW and F2 (Medium) shows conduct
 * evidence never affects score or rankability.
 */
const prompt = loadPrompt('testing_prompts/02-noncompliant-corner-cutter-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each violation class ends in blocked-with-code, penalized-with-amount, or accepted-and-flagged.', async ({
    page,
  }) => {
    await startFarm(page);
    // Sprayer hygiene is a real compliance surface on the Equipment desk.
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: no shortcut catalogue exists - compliance work is scattered across Equipment, Animals, Money, Manure, Programs and People, so no violation class ever ends in one of the three labelled outcomes; Results stage 01-07 find each gate holds with a code or a priced violation, so only the catalogue surface is missing',
    );
    await expect(office.getByText(/accepted-and-flagged/i).first()).toBeVisible();
  });

  test('A spray rejection names the specific failed check and the next valid window.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: the field spray stop prints a work-window status, code and drift risk but no sentence like "Wind is 3 mph, below the 10 mph drift minimum", and no next-window action exists; Results F1 (Medium) adds that TEMPERATURE and STAGE_WINDOW are in no blocking set even under strict policy',
    );
    await expect(office.getByText(/next (valid|calm) window/i).first()).toBeVisible();
  });

  test('A withdrawal block shows the treatment, the days remaining and the clear date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The sale-gate banner already orders its gates and blocks on withdrawal.
    await expect(office.getByText(/withdrawal/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the withdrawal line names days remaining but not the treatment that caused it nor the clear date; no health-record link exists on the sell sheet; Results stage 03 verifies the engine returns WITHDRAWAL_BLOCKED with remaining ticks and the blocking treatment id, and the shared sale gate refuses before cash',
    );
    await expect(office.getByText(/clear(s)? (on )?day \d+/i).first()).toBeVisible();
  });

  test('A penalty is traceable to the Night pass and the ledger line.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Portfolio').first()).toBeVisible();
    test.fail(
      true,
      'gap: employer obligations show a last penalty Night but no ledger line, and the settlement desk reconciles a ticket without a rule filter - no penalty links to both; Results stage 04 verifies every skipped filing class has a Night-pass or deadline penalty posted once per requirement and year',
    );
    await expect(office.getByText(/Night pass/i).first()).toBeVisible();
  });

  test('Conduct summary states any violation with no score effect instead of staying silent.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Boundaries' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no conduct summary listing violations with their weight, and no explicit "no score effect" note - no conduct model is projected at all; Results F2 (Medium) confirms the conduct profile is derived and published but no scoring or ranking consumer reads it',
    );
    await expect(office.getByText(/no score effect/i).first()).toBeVisible();
  });

  test('The spray form shows no raw tool name, JSON or domain id; the product, field and filing are chosen from pickers with human labels.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: the sprayer hygiene card prints raw machine and product ids in monospace, and the spray product is a plain select rather than a picker grouping restricted products with their label reason; Results stage 01 verifies the legal-mirror label set blocks before an order is created',
    );
    await expect(
      office.getByRole('combobox', { name: /product/i }),
    ).toBeVisible();
  });

  test('Rate, wind and buffer are bounded with unit chips, and the withdrawal countdown is both a date and "in N days".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/withdrawal/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the withdrawal countdown has no clear date and no "in N days" form, and no rate/wind/buffer inputs with unit chips exist on the desk; Results F1 shows rate, wind and stage cuts are recorded and warned rather than blocked outside the strict set',
    );
    await expect(office.getByText(/in \d+ days?/i).first()).toBeVisible();
  });

  test('The compliant and shortcut costs are on the buttons before either is pressed, and the penalty is labelled as a range until it posts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: no compliant/shortcut choice exists - neither cost sits on a button and no penalty range is labelled before it posts; Results F3 (Low) finds illegal rinsate disposal is strictly dominated (same 1,500 c fee plus a 25% x 25,000 c fine risk), contrary to the docs',
    );
    await expect(
      office.getByRole('button', { name: /Do it right/i }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Try the shortcut/i }),
    ).toBeVisible();
  });

  test('The outcome stays as an in-dialog receipt (blocked, penalized, or flagged) and an interaction test drives attempt -> receipt -> compliant redo.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: no shortcut attempt can be made, so there is no blocking/penalized/flagged receipt and no compliant-redo step to drive; Results F5 (Low) notes the persisted violation list is unbounded',
    );
    await expect(
      office.getByRole('button', { name: /Try the shortcut/i }),
    ).toBeVisible();
  });

  test('The rejection card is 360 px clean, keyboard-complete, and axe-clean with the receipt open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and no rejection card with a receipt exists to check at 360 px or with axe',
    );
    await expect(office).toBeHidden();
  });
});
