# Joint Character Maps for Partition Pruning

**An AI-Guided Approach to Character Position Selection** · Mengdi Liao · MSc in Software Design, IT University of Copenhagen

This repository contains the experiments behind the thesis. A Joint Character Map (Joint CM) selects character positions in a string key, hashes their joint value to a single bit, and stores one bitmap per partition. An unset bit rules out the partition for an equality query. The experiments compare Joint CM with Optimized Bloom and test how much information a language model needs to propose useful positions.

[Browse 12 quantitative thesis figures](figures/README.md) · [Supplementary graphics](figures/README.md#supplementary-graphics) · [Reproduction guide](docs/reproduction.md)

## Selected figures

### Where Joint CM has an advantage

**Figure 2.2** · The selected designs prune more than Optimized Bloom in 13 of 40 comparisons. The largest gain is 17.09 percentage points on Zipfian at 32,000 keys per partition and 0.512 bits per key.

[![Heatmaps of the pruning advantage across five partition sizes and four bitmap budgets for Uniform and Zipfian.](figures/png/figure-2.2-pruning-advantage.png)](figures/svg/figure-2.2-pruning-advantage.svg)

### How the model’s input changes the results

**Figure 5.2** · On Zipfian, the best of twelve proposals reaches 23.98% pruning with raw samples, compared with 13.46% with Basic Input. Combining profiles and samples gives the highest mean. Each enriched condition has one response per workload.

[![Mean and maximum pruning for four input conditions in Experiment B, with Optimized Bloom as the reference.](figures/png/figure-5.2-experiment-b-candidate-performance.png)](figures/svg/figure-5.2-experiment-b-candidate-performance.svg)

### How widely the model explores character positions

**Figure 6.2** · With profiles and 8,000 records per sample (B3), all twelve Uniform proposals select eight positions and share four of them. The twelve Zipfian proposals select four to six positions, with no position common to all twelve.

[![B3 selected positions for 12 proposals per workload. Uniform uses eight positions in every row. Zipfian uses four to six.](figures/png/figure-6.2-b3-position-selection.png)](figures/svg/figure-6.2-b3-position-selection.svg)

[Chapter 2](figures/README.md#chapter-2) · [Chapter 5](figures/README.md#chapter-5) · [Chapter 6](figures/README.md#chapter-6) · [SVG files](figures/svg) · [PNG files](figures/png)

## Reproduce the reported results

Start in the repository root with Python 3.12. This check uses the standard library, the saved responses and the evaluation cache. It works offline without a model key, a dataset download or a Java build.

```sh
python3 reproduce.py check
```

The check validates the preliminary sweep, rebuilds the ABC report in a temporary directory, and checks runtime selection. Expected results include **13 wins in 40 comparisons** for the selected Joint CM designs in Chapter 2 and **816 evaluated report rows** for ABC. Some rows reuse a proposal under a second experiment label.

To rebuild the 12 numbered figures and two supplementary plots from archived results, install the [graphics dependencies](figures/README.md#rebuild-the-gallery) and choose a new output directory.

```sh
python3 figures/build_gallery.py --out build/gallery
```

[Full reproduction guide](docs/reproduction.md) · [Data preparation](docs/data-preparation.md) · [Sources and verification](docs/provenance.md)

## Find an experiment

| Thesis | What changes | Implementation | Results |
| --- | --- | --- | --- |
| §§2.2–2.4 | Bitmap budget, partition size and selected positions | [Preliminary study](preliminary/README.md) | [40 comparisons](preliminary/results/figures/performance_limits.csv) · [full sweep](preliminary/results/position_budget_sensitivity.csv) |
| §§3.2–3.3, 4.1–4.3 | Candidate constraints, prompts, validation and evaluation | [Design](scripts/abc_design.py) · [API](scripts/abc_api.py) · [Java evaluator](src/main/java/charmap/evaluation/ABCBenchmark.java) | [Settings](archive/abc/config.json) · [validation](archive/abc/report/condition_status.csv) |
| §§4.4.1, 5.1 | A1 random, A2 fixed count, A3 free count, supplementary A3-96 | [ABC protocol](docs/experiment-abc.md) · [extension](docs/a3-96-migration.md) | [Pool summaries](archive/abc/report/condition_summary.csv) · [eight additional responses](archive/abc/report/a3_96_call_summary.csv) |
| §§4.4.2, 5.2 | B0 Basic Input, B1 profiles, B2 samples, B3 both | [Condition plan](scripts/abc_design.py) | [Paired comparisons](archive/abc/report/factorial_effects.csv) |
| §§4.4.3, 5.3 | C0 Basic Input and C1–C4 at 2K, 8K, 16K and 32K records per file | [Sampling](scripts/abc_design.py) · [reporting](scripts/abc_reporting.py) | [Candidate results](archive/abc/report/candidate_results.csv) |
| §§4.4.4, 5.4 | AI interaction, profiling, construction and pruning costs | [Timing protocol](docs/rq3-overheads.md) · [JMH](src/jmh/java/charmap/runtime) | [AI](archive/abc/report/ai_overheads.csv) · [profiling](archive/abc/report/preparation_benchmark.csv) · [runtime](archive/abc/runtime/jmh_1796154283658988000/runtime_comparison.csv) |
| Chapter 6 | Stated reasons, chosen positions and observed behavior | [Saved responses](archive/abc/responses.json) | [Candidate-level evidence](archive/abc/report/candidate_results.csv) |

## Reading the results

The formal experiments use 2,926,705 distinct Shalla keys and two workloads of 10 million queries each. Repeated queries count separately. Each partition holds up to 8,000 keys and has a 512-byte bitmap, or 0.512 nominal bits per key. A sample limits what the model sees. Evaluation still uses the full dataset and workload.

The 29 model responses comprise 21 original requests and eight supplementary A3-96 requests. Together they supply 348 proposals. A1 adds 96 random proposals. B0 and C0 reuse A3, and C2 reuses B2. The 816 rows therefore describe proposal–workload and alias combinations. The [baseline results](archive/abc/report/baseline_results.csv) are separate. The reported maxima describe selection on the evaluated workloads. Performance on unseen inputs and end-to-end query latency remain open.

## Development checks

With JDK 21, the Java smoke check compiles both implementations and compares them on a synthetic fixture. The Python suite uses Matplotlib for diagnostic plots. Gradle also runs the JUnit tests and compiles the JMH benchmark.

```sh
python3 tools/smoke_java.py
python3 -m pip install -r requirements-abc.txt
python3 -m unittest discover -s scripts -v
./gradlew test jmhClasses
(cd preliminary && ./gradlew test)
```

The first Gradle build requires network access. The [full reproduction guide](docs/reproduction.md) separates offline checks, evaluation with full inputs and optional new model requests. Only use the live API commands for a new study. They send prompt contents to the provider and can incur charges.
