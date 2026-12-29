"""Rebuild numbered assets in a fresh directory, without modifying the archive."""
import argparse
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
SOURCE = HERE / "source"

# The four illustrations after the numbered list have no figure number in V1.2.
INDEX = {
    "2.1": "joint_cm_construction_pruning",
    "2.2": "pruning_advantage",
    "2.3": "performance_decomposition",
    "2.4": "memory_budget_performance_limits",
    "2.5": "partition_size_information_loss",
    "2.6": "projected_ndv_bitmap_saturation",
    "2.7": "character_count_ceiling",
    "3.1": "joint_cm_design_framework",
    "5.1": "a3_96_character_counts",
    "5.2": "experiment_b_candidate_performance",
    "5.3": "experiment_b_information_loss",
    "5.4": "experiment_c_candidate_performance",
    "5.5": "selected_representation_runtime",
    "supp-2a": "independent_vs_joint",
    "supp-2b": "character_position_selection",
    "supp-3": "candidate_generation_feedback",
    "supp-5": "ai_interaction_overheads",
}


def name(key, stem):
    prefix = ("figure-" + key) if not key.startswith("supp-") else key
    return prefix + "-" + stem.replace("_", "-")


def run(*cmd, cwd=None):
    subprocess.run(cmd, check=True, cwd=cwd)


def export(out):
    out.mkdir(parents=True, exist_ok=False)
    for folder in ["svg", "png"]:
        (out / folder).mkdir()
    with tempfile.TemporaryDirectory() as work:
        root = Path(work)
        plots = root / "plots"
        run(sys.executable, HERE.parent / "reproduce.py", "figures", "--out", plots)
        run("node", SOURCE / "draw_candidate_workflows.mjs", plots / "candidate_generation_feedback.svg")
        run("pdflatex", "-interaction=batchmode", "-halt-on-error", "-no-shell-escape",
            "-output-directory=" + str(root), "framework.tex", cwd=SOURCE / "tikz")
        run("pdftocairo", "-svg", root / "framework.pdf", plots / "joint_cm_design_framework.svg")
        for key, stem in INDEX.items():
            filename = name(key, stem)
            src = SOURCE / (stem + ".svg")
            if not src.exists():
                src = plots / (stem + ".svg")
            svg = out / "svg" / (filename + ".svg")
            png = out / "png" / (filename + ".png")
            shutil.copyfile(src, svg)
            run("inkscape", svg, "--export-width=1800", "--export-background=white",
                "--export-background-opacity=1", "--export-filename=" + str(png))
        print(f"Exported {len(INDEX)} SVG and PNG pairs to {out}")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--out", type=Path, required=True, help="New directory for svg/ and png/")
    export(cli.parse_args().out.resolve())
