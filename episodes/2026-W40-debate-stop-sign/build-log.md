# Build log: W40 debate stop sign

| Date | Action | Result |
|---|---|---|
| 2026-09-29 | Downloaded DebateLedger's public `per_debate_r1_features.csv` | 686,808-byte source copy stored under `build/data/` with CC BY 4.0 attribution in `paper.md`; verified Git blob `1bdde112e3b0be31352e22fed66541eb90f2a46e` |
| 2026-09-29 | Added zero-API Node replay | Scores rows where `r1_majority_changed=1` by substituting saved initial-majority correctness for final correctness; emits overall and per-model signed ledger |
| 2026-09-29 | Ran `node build/replay.mjs --selftest` | `selftest: PASS` |
| 2026-09-29 | Ran `node build/replay.mjs` | Wrote `build/runs/replay-summary.json` |

Commands:

```powershell
node build/replay.mjs --selftest
node build/replay.mjs
```

Interpretation boundary: this is an outcome-level counterfactual over released correctness labels, not a live intervention, model run, or causal/generalization claim.

Result: 6,925 debate rows; the rule triggers on 1,517 rows. It changes measured correctness on 784 rows: 149 collapses prevented and 635 corrections lost. The remaining 733 triggered rows retain the same correctness. Equal-weight net: -486. Baseline: 4,021/6,925 (58.06%); replay: 3,535/6,925 (51.05%); accuracy delta: -7.02 percentage points. Break-even collapse/correction weight ratio: 4.2617. The 149 prevented rows are 149 of the 253 source rows marked `collapsed=1`. Per-model results are in `build/runs/replay-summary.json`.
