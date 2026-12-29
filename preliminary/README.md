# Preliminary experiments · Chapter 2

Run these commands from the **repository root**, with the three verified files in `data/shalla`. The [data guide](../docs/data-preparation.md) explains how to generate them. This directory has its own Java sources and Gradle wrapper so that the original evaluator remains available alongside the ABC evaluator.

## Selection and scope

The historical candidate file includes 12 random proposals and 12 AI proposals. Chapter 2 restricts its selection to the **eight random four-position proposals**. Their winners at 8,000 keys and 512 bytes are R1_02 for Uniform (1, 3, 5, 11) and R1_06 for Zipfian (6, 7, −10, −5). Both also win in the larger random pool. Selection is fixed across all resource settings.

The raw sweep has 23 configurations, two workloads and seven methods, giving 322 rows. Chapter 2 uses 20 matched settings per workload at 0.512, 1.024, 2.048 and 4.096 nominal bits per key. The extra 256-byte configurations at 8K, 32K and 128K remain in the archive. The [plot source](../figures/source/plot_pruning_advantage.mjs) selects the matched grid. The [derived CSV](results/figures/performance_limits.csv) records both losses and the difference from Optimized Bloom in percentage points.

## Re-evaluate the selection pool and exact profiles

Choose an unused output directory. The 25 maps in the TSV include a reference design. The frozen proposal file associates designs with the proposal IDs used in the figures.

```sh
set -eu
DATA="$PWD/data/shalla"
OUT="$PWD/build/preliminary"
mkdir -p "$OUT/selection"
cp preliminary/runs/experiment3_unified_hashing/frozen.json "$OUT/selection/"
(cd preliminary && ./gradlew positionEvaluator -PdataDir="$DATA" -PoutputDir="$OUT/selection/benchmark" -Pheap=8g)
python3 preliminary/scripts/experiment3.py report --out "$OUT/selection"
python3 preliminary/scripts/verify_java_parity.py "$OUT/selection/benchmark/results.csv" preliminary/runs/experiment3_unified_hashing/results.csv
(cd preliminary && ./gradlew jointProfile -PdataDir="$DATA" -PoutputDir="$OUT/profile" -Pheap=8g)
python3 preliminary/scripts/verify_java_parity.py "$OUT/profile" preliminary/results/joint_profile
```

## Replay the fixed designs

Keep the variables from the preceding block. The sweep checks the input hashes and compares its selection point with the archived run. The two-workload experiment may require substantial time and memory.

```sh
export JAVA_HEAP=8g
for p in 500 2000 8000 32000 128000; do
  python3 preliminary/scripts/position_budget_sensitivity.py run --partition-size "$p" --data "$DATA" --out "$OUT/grid"
done
python3 preliminary/scripts/position_budget_sensitivity.py merge --source-dir "$OUT/grid" --output "$OUT/sweep.csv"
python3 preliminary/scripts/verify_java_parity.py "$OUT/sweep.csv" preliminary/results/position_budget_sensitivity.csv
```

The historical plotting scripts under `preliminary/scripts` write into `preliminary/results/figures`. Use the root-level `reproduce.py figures` command for the thesis versions in a fresh directory.
