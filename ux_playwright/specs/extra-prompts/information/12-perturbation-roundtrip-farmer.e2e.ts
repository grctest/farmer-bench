import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Perturbation-roundtrip farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Practice Lab's "renamed labels" toggle,
 * the translation log drawer and the state comparison card.
 *
 * Analysis (Partially supported): A perturbation profile can be chosen for AI
 * jobs and from the play CLI, the manifest records it, and the engine
 * translates aliases and rewritten arguments back before dispatch; but the
 * player never sees an alias resolved to its canonical action, there is no
 * state comparison beyond one hash, and Guided Farm has no renamed-label toggle
 * at all.
 *
 * Results (prompt_results/agent-extra-readiness/information/perturbation-roundtrip-farmer):
 * verdict ready-with-findings across 8 audited stages; findings 2 high (P1 the
 * units profile does not round-trip most displayed area fields, P2 the CLI
 * probe cannot exercise renamed calls), 2 medium (P3 renamed interface applied
 * inconsistently, P4 the V12 profile-parity verifier has no implementation),
 * 2 low (P5, P6). No perturbed name reaches canonical state, alerts or
 * settlement.
 */
const prompt = loadPrompt('extra-prompts/information/12-perturbation-roundtrip-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every renamed call is logged with its canonical tool and restored arguments.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await expect(index.getByRole('textbox', { name: 'Search tools' })).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Practice Lab and its renamed-labels toggle do not exist in Guided Farm, so no translation log is kept',
    );
    await expect(page.getByText('Translation log')).toBeVisible();
  });

  test('The same seed and calls produce the same fields, orders and cash under every profile.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no perturbation profile selector and no state comparison card to prove two profiles settle the same - the round trip is sound for identical canonical calls (stage 5), but P2 shows the CLI probe cannot exercise a renamed call and P4 shows the V12 parity verifier has no implementation',
    );
    await expect(page.getByText(/same state/i)).toBeVisible();
  });

  test('A renamed label never appears in farm state, work orders or alerts.', async ({
    page,
  }) => {
    await startFarm(page);
    const farmstead = page.getByRole('region', { name: 'Farmstead' });
    await expect(farmstead).toBeVisible();
    // Results (stages 5 and 7): a perturbed call is canonicalised before
    // dispatch and no perturbed name is written into state, work orders or
    // alerts; run provenance is stored out of band under a non-enumerable key.
    expect(
      await farmstead.innerText(),
      'no renamed (_v2) label in the farm state',
    ).not.toMatch(/\w+_v2\b/);
    await page.getByRole('tab', { name: /^Journal/ }).click();
    const journal = page.getByRole('region', { name: /Journal turns/ });
    await expect(journal).toBeVisible();
    expect(
      await journal.innerText(),
      'no renamed label in the journal or its alerts either',
    ).not.toMatch(/\w+_v2\b/);
  });

  test('Any state difference between profiles is surfaced with the call and the field.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: no per-profile comparison runs, so a difference cannot be surfaced with its call and field',
    );
    await expect(page.getByText(/translated differently from the baseline/i)).toBeVisible();
  });

  test('No call id, alias or raw JSON appears as the primary label; each log row shows alias -> canonical farmer name with arguments in named fields.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await expect(index.getByRole('combobox', { name: 'Tool domain' })).toBeVisible();
    expect(
      await index.innerText(),
      'no raw JSON in the tool drawer',
    ).not.toMatch(/[{[]\s*"[^"]+"\s*:/);
    test.fail(
      true,
      'gap: there is no translation log - the drawer lists canonical names only, with the raw tool name in monospace, never an alias -> canonical row; P3 adds that the renamed interface itself is applied only to the available-tools line and native schemas',
    );
    await expect(index.getByText(/canonical/i).first()).toBeVisible();
    await expect(
      index.locator('li .font-mono'),
      'the raw tool name is not the primary label on a row',
    ).toHaveCount(0);
  });

  test('The seed is bounded and defaulted to the current run, and the profile picker describes each profile in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: no perturbation profile picker or seed field exists in the Practice Lab',
    );
    await expect(page.getByRole('combobox', { name: /profile/i })).toBeVisible();
  });

  test('The comparison verdict names the seed, the profiles and the row counts, and expands to row-level same/differs.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: no comparison verdict row exists with a seed, profile pair and row counts',
    );
    await expect(page.getByText(/rows compared/i)).toBeVisible();
  });

  test('A differing or missing row is surfaced with its field and amount, never averaged into "same".', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no row-level comparison, so a missing row cannot be shown as "missing in renamed run"',
    );
    await expect(page.getByText(/missing in renamed run/i)).toBeVisible();
  });

  test('At 360 px the comparison has no horizontal overflow, targets are 44 px, and axe is clean with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: there is no comparison card to open, and dock controls are below 44 px',
    );
    await noOverflow360(page);
    await axeClean(page);
    await expect(page.getByText(/state comparison/i)).toBeVisible();
  });
});
