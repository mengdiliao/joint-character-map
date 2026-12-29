"""Rebuild the supplementary analysis of B3 position selection from archived proposals."""
import argparse
import csv
from pathlib import Path
import re
import subprocess
import tempfile

SOURCE = Path(__file__).resolve().parent
REFERENCE = SOURCE / "b3_position_selection.tex"
DATA = SOURCE.parents[1] / "archive/abc/report/candidate_results.csv"


def render(data, layout):
    with data.open(encoding="utf-8", newline="") as stream:
        rows = [r for r in csv.DictReader(stream) if r["group"] == "B3"]
    by_id = {r["proposal_id"]: r for r in rows}
    if len(rows) != 24 or len(by_id) != 24:
        raise ValueError("Expected 24 distinct B3 proposal IDs")

    panels = []
    for workload in ("uniform", "zipf"):
        lines = []
        for i in range(1, 13):
            key = f"B3_{workload}_{i:02d}"
            r = by_id[key]
            if (r["workload"], r["sample_records_per_file"], r["evaluation_status"]) != (
                    workload, "8000", "evaluated"):
                raise ValueError(f"Unexpected B3 condition for {key}")
            positions = [int(p) for p in r["positions"].split(";")]
            k = len(positions)
            if not (1 <= k <= 8 and k == len(set(positions)) == int(r["character_count"])
                    and all(-10 <= p <= 12 for p in positions)):
                raise ValueError(f"Cannot plot positions for {key}")
            indices = ",".join(map(str, positions))
            lines.append(rf"\proposal{{{i}}}{{{k}}}{{{indices}}}")
        panels.append("\n".join(lines))

    # Discard both blocks of numeric rows. Only the TikZ layout is reused.
    parts = re.split(r"(?m)(?:^\\proposal\{[^\n]+\n)+", layout)
    if len(parts) != 3:
        raise ValueError("Expected two proposal panels in the supplementary layout")
    return parts[0] + panels[0] + "\n" + parts[1] + panels[1] + "\n" + parts[2]


def build(out):
    original = REFERENCE.read_text(encoding="utf-8")
    regenerated = render(DATA, original)
    if regenerated != original:
        raise ValueError("The B3 CSV and the archived supplementary figure disagree")
    out.mkdir(parents=True, exist_ok=True)
    (out / REFERENCE.name).write_text(regenerated, encoding="utf-8")
    with tempfile.TemporaryDirectory() as work:
        wrapper = Path(work) / "plot.tex"
        wrapper.write_text(r"""\documentclass[11pt,border=2pt]{standalone}
\usepackage[T1]{fontenc}
\usepackage{lmodern,tikz}
\definecolor{JointCM}{HTML}{087E75}
\definecolor{ProjectionLoss}{HTML}{AEBDCC}
\definecolor{Oracle}{HTML}{202832}
\begin{document}
""" + regenerated + "\n" + r"\end{document}", encoding="utf-8")
        subprocess.run(["pdflatex", "-interaction=batchmode", "-halt-on-error",
                        "-no-shell-escape", wrapper.name], cwd=work, check=True)
        subprocess.run(["pdftocairo", "-svg", Path(work) / "plot.pdf",
                        out / "b3_position_selection.svg"], check=True)
    subprocess.run(["inkscape", out / "b3_position_selection.svg", "--export-width=1800",
                    "--export-background=white", "--export-background-opacity=1",
                    "--export-filename=" + str(out / "b3_position_selection.png")], check=True)
    print("Verified all 24 B3 proposals and exported the supplementary plot.")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--out", type=Path, required=True)
    build(cli.parse_args().out)
