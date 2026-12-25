#!/usr/bin/env python3
"""Aggregate Vendor Compliance Matrix scores from a CSV file.

Expected columns: capability,weight,<model_a>,<model_b>,...  Header names are
matched without regard to case. "weight" is optional, and so are "notes" and
"how it is measured", which are ignored, so the template's table can be used as
it stands. Scores run from 1 to 5.

Untested capabilities are left blank in the matrix, which is the normal case -
a matrix is workload-specific and partial by design (Chapter 21). A blank cell
therefore means "not tested", never "scored zero". Each model is scored only
across the capabilities it was actually tested on, and the coverage figure
tells you how much of the matrix that score rests on.

Comparing two models on different subsets of capabilities is not meaningful,
so a warning is printed when coverage differs.

Usage:
    vendor_matrix_score.py MATRIX.csv [--min-coverage 0.8]
"""

from __future__ import annotations

import argparse
import csv
from pathlib import Path

RESERVED = {"capability", "weight", "notes", "how it is measured"}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("csv_path", type=Path)
    parser.add_argument("--min-coverage", type=float, default=0.0,
                        help="warn when a model was tested on less than this "
                             "fraction of total weight (0.0-1.0)")
    args = parser.parse_args()

    with args.csv_path.open(newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        reader.fieldnames = [
            name.strip().lower() if name.strip().lower() in RESERVED else name.strip()
            for name in reader.fieldnames or []]
        rows = list(reader)

    if not rows:
        raise SystemExit("empty matrix")

    models = [c for c in rows[0] if c and c not in RESERVED]
    if not models:
        raise SystemExit("no model columns found")

    scored: dict[str, float] = {m: 0.0 for m in models}
    tested: dict[str, float] = {m: 0.0 for m in models}
    untested: dict[str, list[str]] = {m: [] for m in models}
    total_weight = 0.0

    for row in rows:
        capability = (row.get("capability") or "").strip()
        try:
            weight = float(row.get("weight") or 1.0)
        except ValueError:
            raise SystemExit(f"non-numeric weight for capability {capability!r}")
        if not 0 < weight < float("inf"):
            raise SystemExit(f"weight must be positive for capability {capability!r}")
        total_weight += weight
        for model in models:
            cell = (row.get(model) or "").strip()
            if not cell:
                untested[model].append(capability)
                continue
            try:
                score = float(cell)
            except ValueError:
                raise SystemExit(
                    f"non-numeric score {cell!r} for {model!r} / {capability!r}")
            if not 1 <= score <= 5:
                raise SystemExit(
                    f"score {cell!r} for {model!r} / {capability!r} is not from 1 to 5")
            scored[model] += score * weight
            tested[model] += weight

    results = []
    for model in models:
        if tested[model] == 0:
            results.append((model, None, 0.0))
            continue
        results.append((model,
                        scored[model] / tested[model],
                        tested[model] / total_weight if total_weight else 0.0))

    results.sort(key=lambda r: (r[1] is not None, r[1] or 0.0), reverse=True)

    width = max(len(m) for m in models)
    for model, score, coverage in results:
        if score is None:
            print(f"{model:<{width}}  not tested")
            continue
        print(f"{model:<{width}}  {score:.2f}  (coverage {coverage:.0%})")

    # Compare the capabilities, not the percentages: two models can each cover
    # half of the matrix and have nothing in common.
    if len({frozenset(untested[m]) for m, s, _ in results if s is not None}) > 1:
        print("\nwarning: models were tested on different capability sets; "
              "scores are not directly comparable")
    for model, score, coverage in results:
        if score is not None and coverage < args.min_coverage:
            print(f"warning: {model} coverage {coverage:.0%} is below "
                  f"--min-coverage {args.min_coverage:.0%}; untested: "
                  f"{', '.join(untested[model]) or 'none'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
