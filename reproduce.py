#!/usr/bin/env python3
"""Offline checks, thesis plots, and setup for full evaluation with frozen proposals."""
import argparse
import csv
import hashlib
import math
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
PRE = ROOT / "preliminary"
ABC = ROOT / "archive/abc"
REPORT = ABC / "report"
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(1, str(PRE / "scripts"))

from abc_design import (add_a3_96, config, digest, load, prepare,
                        random_candidates, save)
from abc_evaluation import (cache_path, fingerprint, read_cache,
                            read_candidates)
from abc_reporting import report
from abc_runtime import runtime_targets
from experiment3 import EXPECTED
import position_budget_sensitivity as sweep


def require(ok, message):
    if not ok:
        raise ValueError(message)


def csv_rows(file):
    with file.open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


def install_responses(out, cfg):
    """Expand only saved response text and the fields used for accounting."""
    records = load(ABC / "responses.json")
    require(set(records) == {c["id"] for c in cfg["conditions"]}, "Condition IDs differ")
    for condition in cfg["conditions"]:
        key = condition["id"]
        record = records[key]
        target = out / "conditions" / key
        gen = target / "generation"
        gen.mkdir(parents=True, exist_ok=False)
        require(record["count"]["prompt_sha256"] == condition["prompt_sha256"],
                "Unexpected prompt digest for " + key)
        response = record["response"].encode("utf-8")
        require(hashlib.sha256(response).hexdigest() == record["sha256"],
                "Changed response for " + key)
        (gen / "response.txt").write_bytes(response)
        save(gen / "generation.json", record["generation"])
        save(target / "token_count.json", record["count"])


def compare_report(reference, rebuilt):
    if reference.name not in {"design_overheads_conditions.csv", "design_overheads_workloads.csv"}:
        require(reference.read_bytes() == rebuilt.read_bytes(), "Report differs: " + reference.name)
        return
    # The report times the minimum search on each invocation, even with cached scores.
    measured = {"winner_ranking_seconds", "candidate_selection_seconds",
                "estimated_total_design_seconds"}
    old, new = csv_rows(reference), csv_rows(rebuilt)
    require(len(old) == len(new) > 0, "Overhead row count")
    for a, b in zip(old, new):
        require(a.keys() == b.keys(), "Overhead columns")
        for field in a.keys() - measured:
            if field in {"candidate_construction_seconds", "candidate_pruning_seconds"}:
                require(math.isclose(float(a[field]), float(b[field]), rel_tol=1e-12), field)
            else:
                require(a[field] == b[field], f"{reference.name}: {field}")
        require(bool(a["estimated_total_design_seconds"]) == bool(b["estimated_total_design_seconds"]),
                "Total availability changed")
        for row in (a, b):
            rank = float(row["winner_ranking_seconds"])
            selection = (float(row["candidate_construction_seconds"]) +
                         float(row["candidate_pruning_seconds"]) + rank)
            require(math.isfinite(rank) and rank >= 0, "Invalid ranking time")
            require(math.isclose(selection, float(row["candidate_selection_seconds"]),
                                 rel_tol=1e-12), "Selection total")
            total = row["estimated_total_design_seconds"]
            require(bool(total) == bool(row["design_before_selection_seconds"]), "Incomplete total")
            if total:
                require(math.isclose(float(row["design_before_selection_seconds"]) + selection,
                                     float(total), rel_tol=1e-12), "Design total")


def check():
    sweep.validate_selections()
    rows = sweep.read_csv(PRE / "results/position_budget_sensitivity.csv")
    sweep.validate_matrix_rows(rows, list(sweep.BUDGETS))
    sweep.verify_anchor(rows)
    require(len(rows) == 322, "Incomplete preliminary grid")
    pool = csv_rows(sweep.SRC / "proposal_results.csv")
    grid = csv_rows(PRE / "results/figures/performance_limits.csv")
    require(len(grid) == 40, "Incomplete Chapter 2 comparisons")
    for workload, chosen in [("uniform", "R1_02"), ("zipf", "R1_06")]:
        four = [r for r in pool if r["workload"] == workload and r["group"] == "Random"
                and len(r["positions"].split(";")) == 4]
        require(len(four) == 8, "Unexpected four-position pool")
        best = max(four, key=lambda r: float(r["pruning_pct"]))
        require(best["proposal_id"] == chosen, "Unexpected selection")
        points = [r for r in grid if r["workload"] == workload]
        require(len(points) == 20 and all(r["positions"] == best["positions"] for r in points),
                "Selection changed across the resource grid")
    require(sum(float(r["jcm_minus_bloom_pp"]) > 0 for r in grid) == 13, "Unexpected wins")
    print("Preliminary: 322 rows. Chapter 2: 8 eligible candidates, 13 wins in 40 comparisons.")
    cfg = load(ABC / "config.json")
    require(cfg["input_sha256"] == EXPECTED, "Unexpected input hashes")
    require(cfg["random_sha256"] == digest(ABC / "random_candidates.json")
            and random_candidates() == load(ABC / "random_candidates.json"),
            "A1 random proposals differ")
    cache = read_cache(ABC, cfg)
    require(len(cache) == 639, "Unexpected evaluation cache or fingerprint " + fingerprint(cfg))
    require(all(int(r["false_negatives"]) == 0 for r in cache.values()), "False negative")
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp)
        install_responses(out, cfg)
        shutil.copyfile(ABC / "random_candidates.json", out / "random_candidates.json")
        shutil.copytree(ABC / "preparation_benchmark", out / "preparation_benchmark")
        target = cache_path(out, cfg)
        target.parent.mkdir(parents=True)
        shutil.copyfile(cache_path(ABC, cfg), target)
        proposals, statuses = read_candidates(out, cfg, require=True)
        require(len(statuses) == 29 and all(s["valid"] == 12 for s in statuses),
                "Incomplete or invalid generations")
        require(len(proposals) == 444, "Unexpected proposal count")
        report(out, cfg)
        recreated = out / "report"
        expected = sorted(REPORT.glob("*.csv"))
        require(len(expected) == 14 and {p.name for p in expected} ==
                {p.name for p in recreated.glob("*.csv")}, "Report file set differs")
        for path in expected:
            compare_report(path, recreated / path.name)
        candidates = csv_rows(recreated / "candidate_results.csv")
        require(len(candidates) == 816 and all(r["evaluation_status"] == "evaluated"
                for r in candidates), "Incomplete candidate results")
        targets, _ = runtime_targets(proposals, cache)
        folder, = (ABC / "runtime").glob("jmh_*")
        measured = csv_rows(folder / "runtime_comparison.csv")
        require({(t["group"], t["workload"], t["design_id"]) for t in targets} ==
                {(t["group"], t["workload"], t["design_id"]) for t in measured},
                "Runtime design selection differs")
    print("ABC: 29 responses, 444 proposal slots including A1, 639 cache entries,")
    print("816 report rows including aliases. 12 exact CSVs, two timing tables and runtime targets verified.")


def figures(out):
    def plot(name, *args):
        subprocess.run(["node", ROOT / "figures/source" / ("plot_" + name + ".mjs"),
                        *args], check=True)

    out.mkdir(parents=True, exist_ok=False)
    grid = PRE / "results/position_budget_sensitivity.csv"
    plot("pruning_advantage", grid, out / "pruning_advantage.svg")
    plot("performance_mechanisms", grid, PRE / "results/figures/performance_limits.csv", out)
    plot("character_selection", PRE / "results/joint_profile/partitions.csv",
         PRE / "runs/experiment3_unified_hashing/proposal_results.csv", grid, out)
    candidate = REPORT / "candidate_results.csv"
    plot("a3_96_character_counts", candidate, out / "a3_96_character_counts.svg")
    for experiment in ["experiment_b", "experiment_c"]:
        plot(experiment, candidate, REPORT / "condition_summary.csv",
             REPORT / "baseline_results.csv", out)
    runtime, = (ABC / "runtime").glob("jmh_*")
    plot("overheads", REPORT / "ai_overheads.csv", runtime / "runtime_comparison.csv",
         runtime / "runtime_summary.csv", runtime / "runtime_iterations.csv", out)
    manifest = load(ROOT / "figures/svg-blobs.json")
    require(set(manifest) == {p.name for p in out.glob("*.svg")}, "Figure set differs")
    for name, blob in manifest.items():
        data = (out / name).read_bytes()
        header = f"blob {len(data)}".encode() + bytes(1)
        require(hashlib.sha1(header + data).hexdigest() == blob, "SVG differs: " + name)
    print("All 13 SVGs match the archived figure sources:", out)


def stage(data, out):
    """Rebuild prompts locally from the pinned data, with an empty evaluation cache."""
    saved = load(ABC / "config.json")
    prepare(data, out, saved["sample_sizes"], saved["model"], False, saved["max_input_tokens"])
    add_a3_96(out)
    cfg = config(out)
    for k in saved:
        if k not in ("data_dir", "timing_seconds"):
            require(cfg[k] == saved[k], "Prepared setting or prompt differs: " + k)
    require(fingerprint(cfg) == fingerprint(saved) and cache_path(ABC, cfg).exists(),
            "Java implementation or settings differ from the archive")
    install_responses(out, cfg)
    _, statuses = read_candidates(out, cfg, require=True)
    require(all(s["valid"] == 12 for s in statuses), "Incomplete generation")
    print("Ready for evaluation without model requests:", out)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    tasks = parser.add_subparsers(dest="action", required=True)
    tasks.add_parser("check", help="Rebuild and compare the archived report offline")
    draw = tasks.add_parser("figures", help="Render thesis experiment SVGs with Node.js")
    draw.add_argument("--out", type=Path, default=ROOT / "build/figures")
    replay = tasks.add_parser("stage", help="Prepare a new run with saved model responses")
    replay.add_argument("--data", type=Path, default=ROOT / "data/shalla")
    replay.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    if args.action == "check":
        check()
    elif args.action == "figures":
        figures(args.out.resolve())
    else:
        stage(args.data.resolve(), args.out.resolve())
