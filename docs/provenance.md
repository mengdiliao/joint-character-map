# Source provenance

The repository combines three source snapshots. Each pin identifies the input used for this migration.

| Source | Files retained |
| --- | --- |
| [Curated experiments · 1ed3b91](https://github.com/mengdiliao/charmap_explore/tree/1ed3b912f742a799504cbbe63ada9daa0879400d) | Root Java, JMH and Gradle files, data preparation, ABC implementation and tests, preliminary measurements and ABC report inputs |
| [Preliminary implementation · 6a2d349](https://github.com/mengdiliao/charmap_explore/tree/6a2d349e426a59a9c90cf7c4b74d632a55c7a1c9) | Isolated Java and Gradle project under preliminary/, position sweep, selected positions, parity checks and historical plotting scripts |
| Thesis figure sources · 7d32684c24ace73e5cfb57cb565ffc0feb1602a3 | Seven plotting scripts and reference Git blob IDs for the experimental SVGs |

The original ABC and supplementary A3-96 measurements entered the curated branch from [98d329a](https://github.com/mengdiliao/charmap_explore/tree/98d329a1a1fe57c45134c28c26bdd132006da7ec). The [data guide](data-preparation.md) records the upstream Shalla source, generator and hashes. The data are subject to the original providers’ terms.

## Preserving compatibility

The ABC cache fingerprint includes every Java source under the root src/main/java tree, build.gradle, input hashes, partition capacity, budget, seed and hash version. The original Java files and build.gradle remain byte-identical. The expected fingerprint is `7ed5a80948d5df6770aad7df277a4bad3035bd66058678ea0505979560d3213b`. The two Gradle project names preserve the original build settings. Older entry points coexist with the thesis code because the ABC scripts import utilities from experiment3.py and experiment4.py and the cache includes the full Java source tree.

The preliminary Java sources come from the original sweep commit. This preserves the historical evaluator separately from ABC's variable-length position lists and exact base-129 diagnostics. The compiled class directories must remain separate.

## Files included and omitted

- The archive contains the 29 final response texts, their individual SHA-256 digests, token counts, timing and stop metadata. The records are grouped in responses.json. Provider message IDs, raw API streams, redundant token API responses and absolute local data paths are omitted. The configuration uses a relative data directory.
- Prompt hashes are retained. The raw prompt bodies, raw sample files and full Shalla data are omitted. The staging command reconstructs the prompt bodies from verified inputs.
- The evaluation cache, report CSVs, profiling measurements, JMH iteration tables, runtime summaries and candidate data retain their original bytes. Intermediate evaluation batches, machine-specific command logs, old workflows, redundant diagnostic plot copies, unrelated experiments and presentation materials are omitted.
- The replot regression test reads the bundled archive. It checks the exact 22 diagnostic PNG filenames, including the four added by A3-96. The historical assertion of 18 predated the extension. These PNGs serve a different purpose from the [figure gallery](../figures/README.md).
- The gallery includes 11 numbered plots from Chapters 2 and 5 and two supplementary plots. The seven archived plotting scripts generate all 13 from the experiment records.
- The separate [B3 position analysis](../supplementary-analysis/b3-position-selection) uses 24 rows in [candidate_results.csv](../archive/abc/report/candidate_results.csv). Its generator checks both panels against the archived TikZ before rendering the plot.
- This migration adds the reproduction commands, score comparison, smoke check, and navigation guides. The original experiment settings, measurements and scoring rules are preserved.

## Checks during migration

On the exported tree, the offline report audit and the SVG verification passed. All 17 Python tests passed. Both sets of Java main sources compiled on Java 21 and produced identical counts with zero false negatives on the shared smoke fixture. The test environment used Python 3.12, NumPy 2.3.5, Matplotlib 3.10.8 and Node.js 24. The historical data preparation dependency remains pinned to NumPy 2.2.6. Gradle/JUnit, a new full Shalla run, fresh JMH measurements and live model calls were outside these checks.
