# Reproduction guide

Choose the level of reproduction you need. All commands start at the repository root in a POSIX shell. Use a fresh output directory for each run. Keep the files in [archive/abc](../archive/abc) and [preliminary/results](../preliminary/results) unchanged.

## 1. Audit the evidence offline

```sh
python3 reproduce.py check
python3 reproduce.py figures --out build/thesis-svg
```

The first command requires only Python 3.12. It checks the fixed designs and selection point in Chapter 2. For ABC it reads the saved proposal texts, validates all 29 responses under the original constraints, and regenerates the 96 A1 proposals. It uses cached measurements to rebuild the 14 report CSVs. This checks the analysis independently of any new model generation. It does not rerun the original workloads.

Twelve CSVs must match byte for byte. The two design overhead tables measure the time spent ranking winners on every invocation. The check compares the underlying records and validates ranking times and both derived totals separately. Floating-point sums for construction and pruning allow a relative tolerance of 1e-12. Neither the stored measurements nor the reported thesis values are overwritten.

The second command uses Node.js 18+ to regenerate the 11 numbered plots from Chapters 2 and 5 and two supplementary plots. It checks all 13 SVGs against [the original Git blob IDs](../figures/svg-blobs.json).

For the complete [figure gallery](../figures/README.md), follow the [graphics setup instructions](../figures/README.md#rebuild-the-gallery) and run the command below. It runs the SVG checks above and exports all 13 PNG previews.

```sh
python3 figures/build_gallery.py --out build/gallery
```

### Supplementary analysis of B3 position selection

The [supplementary plot](../supplementary-analysis/b3-position-selection/b3_position_selection.png) shows the positions chosen in each of the 12 proposals per workload. The two panels follow the order within each response. A row number does not identify a pair across workloads.

To rebuild the TikZ, SVG and PNG from the [candidate records](../archive/abc/report/candidate_results.csv), use Python 3.12, pdfLaTeX with standalone, TikZ and Latin Modern, Poppler (`pdftocairo`) and Inkscape.

```sh
python3 supplementary-analysis/b3-position-selection/plot_b3_positions.py --out build/b3-positions
```

## 2. Run local tests

Use JDK 21, a Python 3.12 virtual environment and the Gradle wrapper. The first dependency installation and Gradle build require internet access. Neither the Python tests nor the Java smoke check sends prompts to a model.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements-abc.txt
python3 -m unittest discover -s scripts -v
python3 tools/smoke_java.py
./gradlew --no-daemon test jmhClasses
(cd preliminary && ./gradlew --no-daemon test)
```

The smoke check tests both evaluators on a tiny synthetic dataset with short keys, repeated queries, absent keys and a partial last partition. The two builds are deliberately separate. Each uses its own implementation of classes under the same Java package.

## 3. Evaluate the original candidates on Shalla

Use [the data guide](data-preparation.md) to obtain the full inputs. The following alternative regenerates them on Linux with GCC, NumPy and network access. The upstream C generator depends on the platform. Keep the hash checks enabled.

```sh
python3 scripts/prepare_shalla.py
python3 -c "from scripts.experiment3 import verify; from pathlib import Path; print(verify(Path('data/shalla')))"
```

For the partition sweep, follow [Chapter 2](../preliminary/README.md). For the formal experiments, use the commands below. Allow sufficient memory for millions of keys, two workloads and an 8 GiB JVM heap.

```sh
set -eu
OUT=runs/frozen-replay
python3 reproduce.py stage --data data/shalla --out "$OUT"
python3 scripts/experiment_abc.py list --out "$OUT"
python3 scripts/experiment_abc.py evaluate --out "$OUT" --condition all --heap 8g
python3 scripts/experiment_abc.py report --out "$OUT"
python3 tools/compare_scores.py "$OUT/report"
```

The staging step rebuilds profiles, samples and prompts locally using the pinned files. It adds A3-96 and checks the settings, random candidates, prompt hashes and evaluator fingerprint. Only then does it attach the saved responses. The run starts with an empty evaluation cache, so the evaluator computes fresh scores. The last command checks the candidate identities, counts, pruning rates, loss decomposition and baselines against the archive. Timing may differ. Each query occurrence contributes once per partition.

## 4. Measure costs on the new machine

After evaluation, reuse the same OUT directory. JMH runs two forks with three warmup and five measured passes per fork. The archived results remain in [runtime](../archive/abc/runtime). Report hardware and software versions alongside any new timings.

```sh
python3 scripts/experiment_abc.py measure-preparation --out "$OUT"
python3 scripts/experiment_abc.py runtime --out "$OUT" --heap 8g
python3 scripts/experiment_abc.py report --out "$OUT" --plots
```

The runtime command writes a new timestamped directory. Model usage and generation times in a frozen replay come from the original calls. Replaying a response does not measure a new request. For details see [the overhead protocol](rq3-overheads.md).

## 5. Optional new model experiment

The [ABC protocol](experiment-abc.md) and [A3-96 extension](a3-96-migration.md) document how the original study generated candidates. Start a new run with `prepare` for this path. Use a separate directory from the archive and frozen replay. The `count-tokens` and `generate` commands contact the provider and can send raw sample records. Generation can incur charges. Check data permissions, model availability and budget before using those commands. Keep credentials in the environment. The original model identifier is part of the experimental record. New generations can differ even under the same settings.
