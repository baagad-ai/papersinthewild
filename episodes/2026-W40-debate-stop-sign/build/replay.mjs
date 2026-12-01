#!/usr/bin/env node
// Zero-API policy replay over DebateLedger's per-debate round-1 features.
import { readFile, writeFile } from 'node:fs/promises';

const here = new URL('.', import.meta.url);
const dataFile = new URL('data/per_debate_r1_features.csv', here);
const outFile = new URL('runs/replay-summary.json', here);

function csv(text) {
  const rows = [];
  let row = [], cell = '', quote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quote && text[i + 1] === '"') { cell += c; i++; } else quote = !quote;
    } else if (c === ',' && !quote) { row.push(cell); cell = ''; }
    else if ((c === '\n' || c === '\r') && !quote) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); if (row.some(Boolean)) rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

function replay(rows) {
  const [header, ...values] = rows;
  const required = ['model', 'init_majority_correct', 'r1_majority_changed', 'final_correct'];
  for (const name of required) assert(header.includes(name), `missing ${name}`);
  const index = Object.fromEntries(header.map((name, i) => [name, i]));
  const total = { debates: 0, frozen: 0, collapsesPrevented: 0, correctionsLost: 0, baselineCorrect: 0, frozenCorrect: 0 };
  const byModel = {};
  for (const valuesRow of values) {
    const model = valuesRow[index.model];
    assert(model, 'missing model');
    const initial = number(valuesRow[index.init_majority_correct]);
    const changed = number(valuesRow[index.r1_majority_changed]);
    const actual = number(valuesRow[index.final_correct]);
    const result = byModel[model] ||= { debates: 0, frozen: 0, collapsesPrevented: 0, correctionsLost: 0, baselineCorrect: 0, frozenCorrect: 0 };
    for (const bucket of [total, result]) {
      bucket.debates++; bucket.baselineCorrect += actual;
      const frozen = changed ? initial : actual;
      bucket.frozenCorrect += frozen;
      if (changed) bucket.frozen++;
      if (changed && initial && !actual) bucket.collapsesPrevented++;
      if (changed && !initial && actual) bucket.correctionsLost++;
    }
  }
  return finish(total, byModel);
}

function finish(total, byModel) {
  const summarize = bucket => ({
    ...bucket,
    equalWeightNet: bucket.collapsesPrevented - bucket.correctionsLost,
    accuracyDelta: (bucket.frozenCorrect - bucket.baselineCorrect) / bucket.debates,
    // At break even: collapseWeight / correctionWeight = correctionsLost / collapsesPrevented.
    breakEvenCollapseToCorrectionWeight: bucket.collapsesPrevented ? bucket.correctionsLost / bucket.collapsesPrevented : null,
  });
  return { policy: 'Freeze to initial majority if r1_majority_changed=1.', metrics: summarize(total), perModel: Object.fromEntries(Object.entries(byModel).sort().map(([model, bucket]) => [model, summarize(bucket)])) };
}

function number(value) { assert(value === '0' || value === '1', `expected binary value, got ${JSON.stringify(value)}`); return Number(value); }
function assert(condition, message) { if (!condition) throw new Error(message); }

function selftest() {
  const result = replay(csv('model,init_majority_correct,r1_majority_changed,final_correct\na,1,1,0\na,0,1,1\nb,1,0,1\n'));
  assert(result.metrics.debates === 3, 'row count');
  assert(result.metrics.collapsesPrevented === 1 && result.metrics.correctionsLost === 1, 'event ledger');
  assert(result.metrics.equalWeightNet === 0 && result.metrics.accuracyDelta === 0, 'equal weight outcome');
  assert(result.metrics.breakEvenCollapseToCorrectionWeight === 1, 'break-even ratio');
  assert(result.perModel.a.frozen === 2 && result.perModel.b.frozen === 0, 'per-model tally');
  let rejected = false;
  try { replay(csv('model,init_majority_correct,r1_majority_changed,final_correct\n,1,1,0\n')); } catch (error) { rejected = error.message === 'missing model'; }
  assert(rejected, 'reject missing model');
  console.log('selftest: PASS');
}

if (process.argv.includes('--selftest')) selftest();
else {
  const result = replay(csv(await readFile(dataFile, 'utf8')));
  await writeFile(outFile, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result.metrics));
}
