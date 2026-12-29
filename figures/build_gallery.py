"""Rebuild numbered assets in a fresh directory, without modifying the archive."""
import argparse
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
SOURCE = HERE / "source"

INDEX = {
    "2.2": "pruning_advantage",
    "2.3": "performance_decomposition",
    "2.4": "memory_budget_performance_limits",
    "2.5": "partition_size_information_loss",
    "2.6": "projected_ndv_bitmap_saturation",
    "2.7": "character_count_ceiling",
    "5.1": "a3_96_character_counts",
    "5.2": "experiment_b_candidate_performance",
    "5.3": "experiment_b_information_loss",
    "5.4": "experiment_c_candidate_performance",
    "5.5": "selected_representation_runtime",
    "6.2": "b3_position_selection",
    "supp-2b": "character_position_selection",
    "supp-5": "ai_interaction_overheads",
}


def name(key, stem):
    prefix = ("figure-" + key) if not key.startswith("supp-") else key
    return prefix + "-" + stem.replace("_", "-")


def run(*cmd):
    subprocess.run(cmd, check=True)


def export(out):
    out.mkdir(parents=True, exist_ok=False)
    for folder in ["svg", "png"]:
        (out / folder).mkdir()
    with tempfile.TemporaryDirectory() as work:
        root = Path(work)
        plots = root / "plots"
        run(sys.executable, HERE.parent / "reproduce.py", "figures", "--out", plots)
        run(sys.executable, SOURCE / "plot_b3_positions.py", "--out", plots)
        shutil.copyfile(plots / "b3_position_selection.tex", out / "b3_position_selection.tex")
        for key, stem in INDEX.items():
            filename = name(key, stem)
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
