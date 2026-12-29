"""Compare a fresh ABC report to the saved scores, ignoring timings and batch paths."""
import argparse
import csv
from pathlib import Path

REFERENCE = Path(__file__).resolve().parents[1] / "archive/abc/report"


def scores(path, keys):
    with path.open(encoding="utf-8", newline="") as src:
        reader = csv.DictReader(src)
        result = {}
        for row in reader:
            if None in row or None in row.values():
                raise ValueError(f"Malformed row in {path}")
            key = tuple(row[name] for name in keys)
            if key in result:
                raise ValueError(f"Duplicate row {key}")
            result[key] = {k: v for k, v in row.items()
                           if k != "evaluation_batch" and not k.endswith("_seconds")}
    return result


def compare(folder):
    for filename, keys in [
        ("baseline_results.csv", ("workload", "algorithm")),
        ("candidate_results.csv", ("group", "source_condition", "proposal_id", "workload")),
    ]:
        saved = scores(REFERENCE / filename, keys)
        actual = scores(folder / filename, keys)
        if not saved or saved.keys() != actual.keys():
            raise ValueError(f"Missing or unexpected keys in {filename}")
        for key, row in saved.items():
            if row != actual[key]:
                fields = [k for k in row.keys() | actual[key].keys()
                          if row.get(k) != actual[key].get(k)]
                raise ValueError(f"{filename} {key} differs in {fields}")
        print(f"{filename}: {len(actual)} rows match")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("report", type=Path)
    compare(cli.parse_args().report)
