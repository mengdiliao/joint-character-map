# Thesis figures

[Chapter 2](#chapter-2) · [Chapter 3](#chapter-3) · [Chapter 5](#chapter-5) · [Supplementary graphics](#supplementary-graphics) · [Rebuild the gallery](#rebuild-the-gallery)

The 13 numbered figures follow the order of the thesis (V1.2). Eleven show experimental results and two explain the method. Four additional graphics appear at the end without thesis figure numbers.

Click any preview to open its vector version. Each entry links to a PNG 1,800 pixels wide. All numbered figures include the TikZ source used in the thesis. All pruning rates count query occurrences.

## Chapter 2

**Joint Character Map**

### Figure 2.1 · Constructing and querying a Joint Character Map

The keys `example.com` and `excellent.com` share the tuple (e, x, o, m). The filter retains the partition for both. The query `test.net` finds a zero at bit 1 and skips the partition.

[![Two stored keys set bits 4 and 6. Lookups show a match, a false positive, and a correct exclusion.](png/figure-2.1-joint-cm-construction-pruning.png)](svg/figure-2.1-joint-cm-construction-pruning.svg)

§2.1.4 · [SVG](svg/figure-2.1-joint-cm-construction-pruning.svg) · [PNG](png/figure-2.1-joint-cm-construction-pruning.png) · [TikZ](source/tikz/conceptual/joint_cm_construction_pruning.tex)

### Figure 2.2 · When does Joint CM prune more than Optimized Bloom?

Each cell gives the difference in pruning rates in percentage points. Blue favors Joint CM and red favors Optimized Bloom. The positions stay fixed within each workload.

[![Heatmaps of the pruning advantage across five partition sizes and four bitmap budgets for Uniform and Zipfian.](png/figure-2.2-pruning-advantage.png)](svg/figure-2.2-pruning-advantage.svg)

§2.2.3 · [SVG](svg/figure-2.2-pruning-advantage.svg) · [PNG](png/figure-2.2-pruning-advantage.png) · [TikZ](source/tikz/experimental/pruning_advantage.tex) · [Drawing script](source/plot_pruning_advantage.mjs) · [Data](../preliminary/results/figures/performance_limits.csv)

### Figure 2.3 · Where pruning opportunities are lost

At 8,000 keys and 0.512 bits per key, projection loss comes from different keys sharing a tuple. Hashing loss occurs when an absent tuple maps to a set bit. The dashed orange line marks the exact ceiling for the selected positions.

[![Stacked bars separate actual pruning, hashing loss and projection loss for each workload.](png/figure-2.3-performance-decomposition.png)](svg/figure-2.3-performance-decomposition.svg)

§2.3.1 · [SVG](svg/figure-2.3-performance-decomposition.svg) · [PNG](png/figure-2.3-performance-decomposition.png) · [TikZ](source/tikz/experimental/performance_decomposition.tex) · [Drawing script](source/plot_performance_mechanisms.mjs) · [Data](../preliminary/results/figures/performance_limits.csv)

### Figure 2.4 · How the bitmap budget limits pruning

With 8,000 keys per partition, more bits reduce hashing loss. Even an unlimited bitmap cannot distinguish keys that share the same selected characters.

[![Pruning curves show the remaining gap to the exact ceiling across four budgets.](png/figure-2.4-memory-budget-performance-limits.png)](svg/figure-2.4-memory-budget-performance-limits.svg)

§2.3.2 · [SVG](svg/figure-2.4-memory-budget-performance-limits.svg) · [PNG](png/figure-2.4-memory-budget-performance-limits.png) · [TikZ](source/tikz/experimental/memory_budget_performance_limits.tex) · [Drawing script](source/plot_performance_mechanisms.mjs) · [Data](../preliminary/results/figures/performance_limits.csv)

### Figure 2.5 · How partition size affects the two losses

At 0.512 bits per key, projection loss grows and hashing loss falls as partitions grow. Both selected designs reach their highest observed pruning rate at 32,000 keys.

[![Stacked bars show opposing changes in projection and hashing losses as partitions grow.](png/figure-2.5-partition-size-information-loss.png)](svg/figure-2.5-partition-size-information-loss.svg)

§2.3.3 · [SVG](svg/figure-2.5-partition-size-information-loss.svg) · [PNG](png/figure-2.5-partition-size-information-loss.png) · [TikZ](source/tikz/experimental/partition_size_information_loss.tex) · [Drawing script](source/plot_performance_mechanisms.mjs) · [Data](../preliminary/results/figures/performance_limits.csv)

### Figure 2.6 · Distinct tuples and bitmap saturation

The left panel compares the number of distinct projected tuples with the number of distinct full keys. The right panel shows the mean fraction of bits set to one. The workload labels identify the selected positions. Neither measure uses query frequencies.

[![The distinct tuple ratio and Joint CM bitmap saturation decline as partition size increases.](png/figure-2.6-projected-ndv-bitmap-saturation.png)](svg/figure-2.6-projected-ndv-bitmap-saturation.svg)

§2.3.4 · [SVG](svg/figure-2.6-projected-ndv-bitmap-saturation.svg) · [PNG](png/figure-2.6-projected-ndv-bitmap-saturation.png) · [TikZ](source/tikz/experimental/projected_ndv_bitmap_saturation.tex) · [Drawing script](source/plot_performance_mechanisms.mjs) · [Data](../preliminary/results/figures/performance_limits.csv)

### Figure 2.7 · What two extra characters can distinguish

The four-position design keeps the first and last characters and adds the second and second-to-last. At 8,000 keys, the exact Uniform ceiling rises from 2.24% to 25.01% before hashing.

[![Two nested sets of character positions have different exact pruning ceilings.](png/figure-2.7-character-count-ceiling.png)](svg/figure-2.7-character-count-ceiling.svg)

§2.4.1 · [SVG](svg/figure-2.7-character-count-ceiling.svg) · [PNG](png/figure-2.7-character-count-ceiling.png) · [TikZ](source/tikz/experimental/character_count_ceiling.tex) · [Drawing script](source/plot_character_selection.mjs) · [Data](../preliminary/results/joint_profile/partitions.csv)

## Chapter 3

**AI-guided Statistic Design**

### Figure 3.1 · How AI proposals become measured designs

The model proposes positions using Basic Input and any supplied profiles or samples. The framework validates candidates, builds the bitmaps on the full dataset and measures pruning on the complete workload. Evaluation scores never feed back into generation.

[![Flowchart showing prompt assembly, candidate validation, construction and independent evaluation.](png/figure-3.1-joint-cm-design-framework.png)](svg/figure-3.1-joint-cm-design-framework.svg)

§3.3.4 · [SVG](svg/figure-3.1-joint-cm-design-framework.svg) · [PNG](png/figure-3.1-joint-cm-design-framework.png) · [TikZ](source/tikz/conceptual/joint_cm_design_framework.tex)

## Chapter 5

**Experimental Results and Analysis**

### Figure 5.1 · How many positions did the model choose?

The eight supplementary A3-96 responses contain 96 proposals and 78 distinct position combinations. Three positions were the most common choice, appearing in 43 proposals.

[![Histogram of 96 proposals by selected character count, with a peak at three positions.](png/figure-5.1-a3-96-character-counts.png)](svg/figure-5.1-a3-96-character-counts.svg)

§5.1.1 · [SVG](svg/figure-5.1-a3-96-character-counts.svg) · [PNG](png/figure-5.1-a3-96-character-counts.png) · [TikZ](source/tikz/experimental/a3_96_character_counts.tex) · [Drawing script](source/plot_a3_96_character_counts.mjs) · [Data](../archive/abc/report/candidate_results.csv)

### Figure 5.2 · Profiles, raw samples or both?

Each condition contributes twelve proposals per workload. The outlined bar gives the mean and the filled bar gives the best observed result. On Zipfian, combining inputs yields the highest mean, while raw samples alone yield the highest maximum.

[![Mean and maximum pruning for four input conditions in Experiment B, with Optimized Bloom as the reference.](png/figure-5.2-experiment-b-candidate-performance.png)](svg/figure-5.2-experiment-b-candidate-performance.svg)

§5.2.1 · [SVG](svg/figure-5.2-experiment-b-candidate-performance.svg) · [PNG](png/figure-5.2-experiment-b-candidate-performance.png) · [TikZ](source/tikz/experimental/experiment_b_candidate_performance.tex) · [Drawing script](source/plot_experiment_b.mjs) · [Data](../archive/abc/report/condition_summary.csv)

### Figure 5.3 · Why a higher ceiling can still yield modest pruning

On Uniform, combining profiles and raw samples reduces mean projection loss to 1.53 percentage points. Hashing then costs 84.01 percentage points, leaving 14.26% mean pruning. These bars summarize pools of proposals.

[![Mean projection loss, hashing loss and achieved pruning under each Experiment B condition.](png/figure-5.3-experiment-b-information-loss.png)](svg/figure-5.3-experiment-b-information-loss.svg)

§5.2.1 · [SVG](svg/figure-5.3-experiment-b-information-loss.svg) · [PNG](png/figure-5.3-experiment-b-information-loss.png) · [TikZ](source/tikz/experimental/experiment_b_information_loss.tex) · [Drawing script](source/plot_experiment_b.mjs) · [Data](../archive/abc/report/candidate_results.csv)

### Figure 5.4 · Does a larger sample improve the best design?

The sample size applies separately to the dataset and query files. On Zipfian, the highest observed pruning rate occurs at 8,000 records per file. On Uniform, Basic Input still gives the best individual result.

[![Experiment C compares Basic Input with four sample sizes from 2K to 32K records per file.](png/figure-5.4-experiment-c-candidate-performance.png)](svg/figure-5.4-experiment-c-candidate-performance.svg)

§5.3.1 · [SVG](svg/figure-5.4-experiment-c-candidate-performance.svg) · [PNG](png/figure-5.4-experiment-c-candidate-performance.png) · [TikZ](source/tikz/experimental/experiment_c_candidate_performance.tex) · [Drawing script](source/plot_experiment_c.mjs) · [Data](../archive/abc/report/condition_summary.csv)

### Figure 5.5 · Time to construct and query the statistic

A ratio below one means a lower mean time than Optimized Bloom. The whiskers show one sample standard deviation divided by the Bloom mean. These measurements cover construction and pruning only.

[![Mean times and variability relative to Optimized Bloom for five selected designs per workload.](png/figure-5.5-selected-representation-runtime.png)](svg/figure-5.5-selected-representation-runtime.svg)

§5.4.2 · [SVG](svg/figure-5.5-selected-representation-runtime.svg) · [PNG](png/figure-5.5-selected-representation-runtime.png) · [TikZ](source/tikz/experimental/selected_representation_runtime.tex) · [Drawing script](source/plot_overheads.mjs) · [Data](../archive/abc/runtime/jmh_1796154283658988000/runtime_comparison.csv)

## Supplementary graphics

These illustrations support the indicated sections. Their filenames use `supp-` to distinguish them from numbered thesis figures.

### Section 2.1.2 · Independent character sets and joint tuples

With `cat` and `dog` stored, every character of `cog` occurs at the corresponding position. Checking the three characters together rules out the query before hashing.

[![Position-wise character sets retain cog while exact joint tuples exclude it.](png/supp-2a-independent-vs-joint.png)](svg/supp-2a-independent-vs-joint.svg)

[SVG](svg/supp-2a-independent-vs-joint.svg) · [PNG](png/supp-2a-independent-vs-joint.png) · [TikZ](source/tikz/conceptual/independent_vs_joint.tex)

### Section 2.4.2 · Eight random choices of four positions

This plot accompanies Table 2.3. The same eight candidates are compared on Uniform and Zipfian, alongside the reference design and the Optimized Bloom baseline.

[![Horizontal bars show changes in candidate rankings across workloads.](png/supp-2b-character-position-selection.png)](svg/supp-2b-character-position-selection.svg)

[SVG](svg/supp-2b-character-position-selection.svg) · [PNG](png/supp-2b-character-position-selection.png) · [TikZ](source/tikz/experimental/character_position_selection.tex) · [Drawing script](source/plot_character_selection.mjs) · [Data](../preliminary/runs/experiment3_unified_hashing/proposal_results.csv)

### Section 3.2.2 · Four ways to generate and evaluate candidates

Panel (b) shows the single-round procedure used here. The other panels illustrate direct generation, iterative refinement and evolutionary search.

[![Four candidate-generation patterns with and without evaluation feedback.](png/supp-3-candidate-generation-feedback.png)](svg/supp-3-candidate-generation-feedback.svg)

[SVG](svg/supp-3-candidate-generation-feedback.svg) · [PNG](png/supp-3-candidate-generation-feedback.png) · [TikZ](source/tikz/conceptual/candidate_generation_feedback.tex) · [Drawing script](source/draw_candidate_workflows.mjs)

### Section 5.4.1 · Token usage and generation time

This companion to Tables 5.2 and 5.3 includes additional diagnostics. The token-counting time shown here is excluded from the overhead measures reported in the thesis.

[![Input tokens, output tokens, counting time and generation time across input conditions.](png/supp-5-ai-interaction-overheads.png)](svg/supp-5-ai-interaction-overheads.svg)

[SVG](svg/supp-5-ai-interaction-overheads.svg) · [PNG](png/supp-5-ai-interaction-overheads.png) · [Drawing script](source/plot_overheads.mjs) · [Data](../archive/abc/report/ai_overheads.csv)


## Rebuild the gallery

Run this command from the repository root with Python 3.12, Node.js 18+, Inkscape, DejaVu Sans, Poppler (`pdftocairo`) and a TeX installation with pdfLaTeX, standalone, TikZ and Latin Modern. Use a new output directory.

```sh
python3 figures/build_gallery.py --out build/gallery
```

The [gallery builder](build_gallery.py) verifies the 13 experimental SVGs, including two supplementary plots. It then exports four conceptual diagrams and renders PNG previews. Figure 3.1 uses [the current thesis drawing](source/tikz/conceptual/joint_cm_design_framework.tex) and [a standalone wrapper](source/tikz/framework.tex). The other diagrams use [the construction drawing](source/joint_cm_construction_pruning.svg), [the character-set example](source/independent_vs_joint.svg) and [the workflow drawing script](source/draw_candidate_workflows.mjs).

The SVG plots use the archived plotting fonts. The thesis uses the TikZ versions for typesetting, so typography can differ. The supplementary plots and the 22 diagnostic PNGs from the ABC replot command serve different purposes. For the experiments behind the figures, see the [reproduction guide](../docs/reproduction.md).

[Back to the project](../README.md)
