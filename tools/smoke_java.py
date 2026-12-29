"""Compile both Java implementations and compare a tiny workload without Gradle."""
import csv
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
JAVAC = ["javac"] if shutil.which("javac") else ["java", "-m", "jdk.compiler/com.sun.tools.javac.Main"]


def run(root, work, data, preliminary):
    base = work / ("preliminary" if preliminary else "abc")
    classes = base / "classes"
    classes.mkdir(parents=True)
    subprocess.run([*JAVAC, "-source", "21", "-target", "21", "-encoding", "UTF-8", "-d", classes,
                    *sorted((root / "src/main/java").rglob("*.java"))], check=True)
    spec = base / "designs.tsv"
    dest = base / "results"
    if preliminary:
        spec.write_text("test\t0\t1\t-2\t-1\n")
        task = ["PositionEvaluator", data, dest, "2", "32", spec, "55"]
    else:
        spec.write_text("OptimizedBloom\t3\t\ntest\t3\t0;1;-2;-1\n")
        task = ["ABCEvaluator", data, dest, spec, "2", "32", "55"]
    subprocess.run(["java", "-cp", classes, "charmap.experiments." + task[0], *task[1:]], check=True, stdout=subprocess.DEVNULL)
    with (dest / "results.csv").open(newline="") as stream:
        rows = list(csv.DictReader(stream))
    actual = {}
    for row in rows:
        key = (row["workload"], row["algorithm"])
        if int(row["false_negatives"]) or int(row["queries"]) != 6 or key in actual:
            raise ValueError(f"Incorrect row {key}")
        actual[key] = int(row["retained"])
    if len(actual) != 6:
        raise ValueError("Missing designs or workloads")
    for workload, matches in [("uniform", 3), ("zipf", 4)]:
        if actual[workload, "Oracle"] != matches:
            raise ValueError("Incorrect exact count")
        for design in ["OptimizedBloom", "test"]:
            if not matches <= actual[workload, design] < 18:
                raise ValueError("Invalid pruning on test data")
    return actual


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp)
        data = work / "inputs"
        data.mkdir()
        (data / "dataset.txt").write_text("a\nab\nab.example\nac.example\nz\n")
        (data / "queries_uniform.txt").write_text("a\nab\nab\nxx\nzz\nother\n")
        (data / "queries_zipf.txt").write_text("z\nz\nz\nab\nother\nother\n")
        early = run(ROOT / "preliminary", work, data, True)
        formal = run(ROOT, work, data, False)
        if formal != early:
            raise ValueError(f"Retained counts differ: {early} vs {formal}")
        print("Java smoke check passed:", formal)
